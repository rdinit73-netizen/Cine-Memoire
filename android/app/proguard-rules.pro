# CineMemoir Release R8 / ProGuard Rules
# Compliant with Google Play 2027 DEX code reduction requirements
# Full R8 shrinking, obfuscation, and bytecode optimization remain active.

# Preserve generic signatures and runtime annotations needed by Gson TypeToken
-keepattributes Signature,InnerClasses,EnclosingMethod,RuntimeVisibleAnnotations,AnnotationDefault

# Keep anonymous TypeToken subclasses used for List<Movie>, List<TVSeries>, Map<String, String>
-keep class com.google.gson.reflect.TypeToken { *; }
-keep class * extends com.google.gson.reflect.TypeToken

# Preserve serialized field names and constructors inside CineMemoir data models for SharedPreferences JSON parity,
# while allowing R8 to obfuscate class names and optimize/strip unused code
-keepclassmembers,allowoptimization class com.cinememoir.app.model.** {
    <fields>;
    <init>(...);
}

# Preserve enum constants used by model enums
-keepclassmembers enum com.cinememoir.app.model.** {
    public static **[] values();
    public static ** valueOf(java.lang.String);
}

# Standard Android WebView JavaScript bridge protection
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}

# Keep @Keep annotated symbols if added
-keep @androidx.annotation.Keep class *
-keepclassmembers class * {
    @androidx.annotation.Keep <fields>;
    @androidx.annotation.Keep <methods>;
}

# Remove verbose debug/info logs from release DEX to further shrink bytecode
-assumenosideeffects class android.util.Log {
    public static boolean isLoggable(java.lang.String, int);
    public static int v(...);
    public static int d(...);
    public static int i(...);
}
