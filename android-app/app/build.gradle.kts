plugins {
  alias(libs.plugins.android.application)
  alias(libs.plugins.compose.compiler)
}

android {
  namespace = "com.aenrox.trubix"
  compileSdk = 36

  defaultConfig {
    applicationId = "com.aenrox.trubix"
    minSdk = 24
    targetSdk = 36
    versionCode = 3
    versionName = "1.2.0"
  }

  androidResources {
    noCompress += listOf("mp3", "ogg", "wav", "m4a", "png", "jpg", "webp", "glb", "gltf", "bin", "hdr")
  }

  signingConfigs {
    create("release") {
      storeFile = file("../trubix-release.jks")
      storePassword = "aenrox2026"
      keyAlias = "trubix"
      keyPassword = "aenrox2026"
    }
  }

  buildTypes {
    release {
      isMinifyEnabled = false
      signingConfig = signingConfigs.getByName("release")
      proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "proguard-rules.pro")
    }
  }

  compileOptions {
    sourceCompatibility = JavaVersion.VERSION_17
    targetCompatibility = JavaVersion.VERSION_17
  }

  buildFeatures {
    compose = true
    aidl = false
    buildConfig = false
    shaders = false
  }

  packaging {
    resources {
      excludes += "/META-INF/{AL2.0,LGPL2.1}"
    }
  }
}

kotlin {
  jvmToolchain(17)
}

dependencies {
  val composeBom = platform(libs.androidx.compose.bom)
  implementation(composeBom)

  implementation(libs.androidx.core.ktx)
  implementation(libs.androidx.lifecycle.runtime.ktx)
  implementation(libs.androidx.activity.compose)
  implementation(libs.androidx.compose.ui)
  implementation(libs.androidx.compose.material3)
}
