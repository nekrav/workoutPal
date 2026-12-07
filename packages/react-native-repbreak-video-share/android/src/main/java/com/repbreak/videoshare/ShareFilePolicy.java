package com.repbreak.videoshare;

final class ShareFilePolicy {
  static final long TTL_MS = 24L * 60L * 60L * 1000L;

  private ShareFilePolicy() {}

  static boolean isStale(long modifiedAtMs, long nowMs) {
    return modifiedAtMs < nowMs - TTL_MS;
  }
}
