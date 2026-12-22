package io.github.uvaysiddin75.ladya;

import android.content.Context;
import android.content.pm.PackageManager;

final class BuildInfo {
    static String version(Context c) {
        try {
            return c.getPackageManager().getPackageInfo(c.getPackageName(), 0).versionName;
        } catch (PackageManager.NameNotFoundException e) {
            return "1";
        }
    }
}
