package com.repbreak.videoshare;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.ClipData;
import android.graphics.Color;
import android.net.Uri;
import android.provider.MediaStore;
import android.text.SpannableString;
import android.text.Spanned;
import android.text.style.BackgroundColorSpan;
import android.text.style.ForegroundColorSpan;
import android.text.style.StyleSpan;
import java.io.File;
import java.io.IOException;
import java.util.Collections;
import java.util.Date;

import androidx.annotation.NonNull;
import androidx.core.content.FileProvider;
import androidx.media3.common.Effect;
import androidx.media3.common.MediaItem;
import androidx.media3.common.MimeTypes;
import androidx.media3.common.util.UnstableApi;
import androidx.media3.effect.OverlayEffect;
import androidx.media3.effect.TextOverlay;
import androidx.media3.transformer.EditedMediaItem;
import androidx.media3.transformer.Effects;
import androidx.media3.transformer.Composition;
import androidx.media3.transformer.ExportException;
import androidx.media3.transformer.ExportResult;
import androidx.media3.transformer.TransformationRequest;
import androidx.media3.transformer.Transformer;

import com.google.common.collect.ImmutableList;

import com.facebook.react.bridge.ActivityEventListener;
import com.facebook.react.bridge.Arguments;
import com.facebook.react.bridge.Promise;
import com.facebook.react.bridge.ReactApplicationContext;
import com.facebook.react.bridge.ReactContextBaseJavaModule;
import com.facebook.react.bridge.ReactMethod;
import com.facebook.react.bridge.ReadableMap;
import com.facebook.react.bridge.WritableMap;
import com.facebook.react.bridge.UiThreadUtil;

@UnstableApi
public final class RepBreakVideoShareModule extends ReactContextBaseJavaModule implements ActivityEventListener {
  private static final int PICK_VIDEO = 8411;
  private static final int RECORD_VIDEO = 8412;
  private Promise pending;
  private Transformer transformer;
  private File cameraFile;
  private File exportFile;
  private String brandText = "RepBreak";
  private String chooserTitle = "Share your RepBreak video";

  RepBreakVideoShareModule(ReactApplicationContext context) {
    super(context);
    context.addActivityEventListener(this);
    cleanupStaleFiles();
  }

  @NonNull @Override public String getName() { return "RepBreakVideoShare"; }

  @ReactMethod
  public void start(ReadableMap options, Promise promise) {
    UiThreadUtil.runOnUiThread(() -> startOnUiThread(options, promise));
  }

  private void startOnUiThread(ReadableMap options, Promise promise) {
    if (pending != null) {
      promise.reject("E_BUSY", "A video is already being prepared.");
      return;
    }
    Activity activity = getCurrentActivity();
    if (activity == null) {
      promise.reject("E_UNAVAILABLE", "Video sharing is unavailable right now.");
      return;
    }
    pending = promise;
    if (options.hasKey("brandText")) brandText = options.getString("brandText");
    if (options.hasKey("chooserTitle")) chooserTitle = options.getString("chooserTitle");
    cleanupStaleFiles();
    activity.runOnUiThread(() -> new AlertDialog.Builder(activity)
      .setTitle("Share a workout video")
      .setItems(new CharSequence[]{"Choose video", "Record video"}, (dialog, which) -> {
        if (which == 0) pickVideo(activity); else recordVideo(activity);
      })
      .setNegativeButton("Cancel", (dialog, which) -> finishCancelled())
      .setOnCancelListener(dialog -> finishCancelled())
      .show());
  }

  @ReactMethod
  public void cancel(Promise promise) {
    UiThreadUtil.runOnUiThread(() -> cancelOnUiThread(promise));
  }

  private void cancelOnUiThread(Promise promise) {
    if (transformer != null) transformer.cancel();
    if (exportFile != null) { exportFile.delete(); exportFile = null; }
    if (cameraFile != null) cameraFile.delete();
    finishCancelled();
    promise.resolve(null);
  }

  private void pickVideo(Activity activity) {
    Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT);
    intent.addCategory(Intent.CATEGORY_OPENABLE);
    intent.setType("video/*");
    launch(activity, intent, PICK_VIDEO, "No app is available to choose a video.");
  }

  private void recordVideo(Activity activity) {
    Intent intent = new Intent(MediaStore.ACTION_VIDEO_CAPTURE);
    if (intent.resolveActivity(activity.getPackageManager()) == null) {
      fail("E_SOURCE_UNAVAILABLE", "No camera app is available to record video.", null);
      return;
    }
    try {
      cameraFile = File.createTempFile("repbreak-camera-", ".mp4", shareDirectory());
      Uri output = FileProvider.getUriForFile(activity,
        activity.getPackageName() + ".repbreak.video.share", cameraFile);
      intent.putExtra(MediaStore.EXTRA_OUTPUT, output);
      intent.addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION | Intent.FLAG_GRANT_READ_URI_PERMISSION);
      launch(activity, intent, RECORD_VIDEO, "No camera app is available to record video.");
    } catch (IOException error) {
      fail("E_INPUT", "RepBreak could not create a camera file.", error);
    }
  }

  private void launch(Activity activity, Intent intent, int requestCode, String message) {
    try {
      activity.startActivityForResult(intent, requestCode);
    } catch (ActivityNotFoundException error) {
      fail("E_SOURCE_UNAVAILABLE", message, error);
    }
  }

  @Override
  public void onActivityResult(Activity activity, int requestCode, int resultCode, Intent data) {
    if (requestCode != PICK_VIDEO && requestCode != RECORD_VIDEO) return;
    if (pending == null) return;
    if (resultCode != Activity.RESULT_OK) {
      if (cameraFile != null) cameraFile.delete();
      finishCancelled();
      return;
    }
    Uri input = requestCode == RECORD_VIDEO
      ? FileProvider.getUriForFile(activity, activity.getPackageName() + ".repbreak.video.share", cameraFile)
      : data == null ? null : data.getData();
    if (input == null) {
      fail("E_INPUT", "The selected video could not be read.", null);
      return;
    }
    export(activity, input);
  }

  @Override public void onNewIntent(Intent intent) {}

  private void export(Activity activity, Uri input) {
    File output = new File(shareDirectory(), "repbreak-" + new Date().getTime() + ".mp4");
    exportFile = output;
    SpannableString label = new SpannableString(brandText);
    label.setSpan(new ForegroundColorSpan(Color.WHITE), 0, label.length(), Spanned.SPAN_EXCLUSIVE_EXCLUSIVE);
    label.setSpan(new BackgroundColorSpan(Color.rgb(41, 122, 242)), 0, label.length(), Spanned.SPAN_EXCLUSIVE_EXCLUSIVE);
    label.setSpan(new StyleSpan(android.graphics.Typeface.BOLD), 0, label.length(), Spanned.SPAN_EXCLUSIVE_EXCLUSIVE);
    TextOverlay text = TextOverlay.createStaticTextOverlay(label);
    Effect overlay = new OverlayEffect(ImmutableList.of(text));
    EditedMediaItem item = new EditedMediaItem.Builder(MediaItem.fromUri(input))
      .setEffects(new Effects(Collections.emptyList(), Collections.singletonList(overlay)))
      .build();
    transformer = new Transformer.Builder(activity)
      .setTransformationRequest(new TransformationRequest.Builder()
        .setVideoMimeType(MimeTypes.VIDEO_H264)
        .setAudioMimeType(MimeTypes.AUDIO_AAC)
        .build())
      .addListener(new Transformer.Listener() {
        @Override public void onCompleted(Composition ignored, ExportResult result) {
          transformer = null;
          if (cameraFile != null) { cameraFile.delete(); cameraFile = null; }
          share(activity, output);
        }
        @Override public void onError(Composition ignored, ExportResult result, ExportException error) {
          transformer = null;
          output.delete();
          if (cameraFile != null) { cameraFile.delete(); cameraFile = null; }
          fail("E_EXPORT", "RepBreak could not export this video.", error);
        }
      }).build();
    transformer.start(item, output.getAbsolutePath());
  }

  private void share(Activity activity, File output) {
    Uri uri = FileProvider.getUriForFile(activity,
      activity.getPackageName() + ".repbreak.video.share", output);
    Intent send = new Intent(Intent.ACTION_SEND);
    send.setType("video/mp4");
    send.putExtra(Intent.EXTRA_STREAM, uri);
    send.setClipData(ClipData.newRawUri("RepBreak video", uri));
    send.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
    Intent chooser = Intent.createChooser(send, chooserTitle);
    chooser.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
    try {
      activity.startActivity(chooser);
      WritableMap result = Arguments.createMap();
      result.putString("status", "shared");
      result.putString("outputUri", uri.toString());
      finish(result);
    } catch (ActivityNotFoundException error) {
      fail("E_SHARE", "No app is available to share or save this video.", error);
    }
  }

  private File shareDirectory() {
    File directory = new File(getReactApplicationContext().getCacheDir(), "RepBreakVideoShares");
    if (!directory.exists()) directory.mkdirs();
    return directory;
  }

  private void cleanupStaleFiles() {
    File[] files = shareDirectory().listFiles();
    if (files == null) return;
    long now = System.currentTimeMillis();
    for (File file : files) if (ShareFilePolicy.isStale(file.lastModified(), now)) file.delete();
  }

  private void finishCancelled() {
    WritableMap result = Arguments.createMap();
    result.putString("status", "cancelled");
    finish(result);
  }

  private void finish(WritableMap value) {
    Promise promise = pending;
    pending = null;
    transformer = null;
    exportFile = null;
    cameraFile = null;
    if (promise != null) promise.resolve(value);
  }

  private void fail(String code, String message, Throwable error) {
    Promise promise = pending;
    pending = null;
    transformer = null;
    if (promise != null) promise.reject(code, message, error);
  }
}
