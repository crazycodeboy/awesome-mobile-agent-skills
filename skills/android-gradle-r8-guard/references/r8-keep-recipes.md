# R8 Full-Mode Keep Recipes (AGP 8+)

## 1. Preserve Generic Signatures & Annotations for Reflection Serializers
```proguard
-keepattributes Signature, InnerClasses, EnclosingMethod
-keepattributes RuntimeVisibleAnnotations, RuntimeVisibleParameterAnnotations
```

## 2. Keep Explicit DTO Models (Prefer Narrow Package Scope)
```proguard
# Keep classes explicitly annotated with @androidx.annotation.Keep
-keep @androidx.annotation.Keep class * { *; }

# Keep Gson @SerializedName fields
-keepclassmembers class * {
    @com.google.gson.annotations.SerializedName <fields>;
}

# Or keep only your network DTO package
-keep class com.example.app.data.model.** { *; }
```

## 3. Keep JNI Native Methods
```proguard
-keepclasseswithmembernames,includedescriptorclasses class * {
    native <methods>;
}
```
