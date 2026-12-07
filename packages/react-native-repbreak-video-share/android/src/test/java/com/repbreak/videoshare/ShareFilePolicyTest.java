package com.repbreak.videoshare;

import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;

import org.junit.Test;

public final class ShareFilePolicyTest {
  @Test public void expiresOnlyFilesOlderThanTwentyFourHours() {
    long now = 2_000_000_000L;
    assertFalse(ShareFilePolicy.isStale(now - ShareFilePolicy.TTL_MS, now));
    assertTrue(ShareFilePolicy.isStale(now - ShareFilePolicy.TTL_MS - 1, now));
    assertFalse(ShareFilePolicy.isStale(now - 60_000, now));
  }
}
