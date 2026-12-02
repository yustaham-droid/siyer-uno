import java.util.Properties

plugins {
    id("com.android.application")
}

// İmza: android/keystore.properties varsa oradan, yoksa imzala.ps1'in verdiği ortam değişkenlerinden okunur.
// İkisi de yoksa paket imzasız üretilir; Play Console'a yüklemeden önce imzalanmalıdır.
val keystoreProps = Properties().apply {
    val f = rootProject.file("keystore.properties")
    if (f.exists()) f.inputStream().use { load(it) }
    else if (System.getenv("SIYER_STORE_PASSWORD") != null && rootProject.file("upload-key.jks").exists()) {
        setProperty("storeFile", "upload-key.jks")
        setProperty("storePassword", System.getenv("SIYER_STORE_PASSWORD"))
        setProperty("keyAlias", "upload")
        setProperty("keyPassword", System.getenv("SIYER_STORE_PASSWORD"))
    }
}

android {
    namespace = "com.siyeruno.app"
    compileSdk {
        version = release(36) {
            minorApiLevel = 1
        }
    }

    defaultConfig {
        applicationId = "com.siyeruno.app"
        minSdk = 24
        targetSdk = 36
        versionCode = 1
        versionName = "1.0.0"
    }

    signingConfigs {
        if (keystoreProps.containsKey("storeFile")) {
            create("upload") {
                storeFile = rootProject.file(keystoreProps.getProperty("storeFile"))
                storePassword = keystoreProps.getProperty("storePassword")
                keyAlias = keystoreProps.getProperty("keyAlias")
                keyPassword = keystoreProps.getProperty("keyPassword")
            }
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            if (keystoreProps.containsKey("storeFile")) signingConfig = signingConfigs.getByName("upload")
        }
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_11
        targetCompatibility = JavaVersion.VERSION_11
    }
}

// Oyunun web dosyalarını (../public) uygulamanın içine kopyala.
val copyWeb by tasks.registering(Sync::class) {
    from(rootProject.file("../public"))
    into(layout.projectDirectory.dir("src/main/assets/www"))
}
tasks.named("preBuild") { dependsOn(copyWeb) }
