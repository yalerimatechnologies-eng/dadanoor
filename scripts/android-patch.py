import os, re, shutil

A = 'android'
APP = A + '/app'
JD = APP + '/src/main/java/com/yalerima/dadanoor'
os.makedirs(JD, exist_ok=True)
for f in os.listdir('native/java'):
    shutil.copy('native/java/' + f, JD + '/' + f)
shutil.copytree('native/res', APP + '/src/main/res', dirs_exist_ok=True)

mp = APP + '/src/main/AndroidManifest.xml'
m = open(mp, encoding='utf-8').read()
if 'AlarmReceiver' not in m:
    perms = '''    <uses-permission android:name="android.permission.POST_NOTIFICATIONS" />
    <uses-permission android:name="android.permission.RECEIVE_BOOT_COMPLETED" />
    <uses-permission android:name="android.permission.FOREGROUND_SERVICE" />
    <uses-permission android:name="android.permission.FOREGROUND_SERVICE_MEDIA_PLAYBACK" />
    <uses-permission android:name="android.permission.WAKE_LOCK" />
    <uses-permission android:name="android.permission.VIBRATE" />
    <uses-permission android:name="android.permission.USE_BIOMETRIC" />
    <uses-permission android:name="android.permission.REQUEST_INSTALL_PACKAGES" />
    <uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION" />
    <uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />
    <uses-feature android:name="android.hardware.location.gps" android:required="false" />
'''
    comps = '''        <receiver android:name=".AlarmReceiver" android:exported="false" />
        <receiver android:name=".BootReceiver" android:exported="true">
            <intent-filter>
                <action android:name="android.intent.action.BOOT_COMPLETED" />
                <action android:name="android.intent.action.MY_PACKAGE_REPLACED" />
                <action android:name="android.intent.action.TIMEZONE_CHANGED" />
                <action android:name="android.intent.action.TIME_SET" />
            </intent-filter>
        </receiver>
        <service android:name=".AdhanService" android:exported="false" android:foregroundServiceType="mediaPlayback" />
'''
    m = m.replace('<application', perms + '    <application', 1)
    m = m.replace('</application>', comps + '    </application>', 1)
    open(mp, 'w', encoding='utf-8').write(m)

vp = A + '/variables.gradle'
v = open(vp, encoding='utf-8').read()
v = re.sub(r'minSdkVersion\s*=\s*\d+', 'minSdkVersion = 29', v)
open(vp, 'w', encoding='utf-8').write(v)

bp = APP + '/build.gradle'
b = open(bp, encoding='utf-8').read()
run = os.environ.get('GITHUB_RUN_NUMBER', '1')
b = re.sub(r'versionCode\s+\d+', 'versionCode ' + run, b, count=1)
b = re.sub(r'versionName\s+"[^"]*"', 'versionName "' + open('APP_VERSION').read().strip() + '"', b, count=1)
ks = os.environ.get('KEYSTORE_FILE', '')
if ks and os.path.exists(ks) and 'signingConfigs' not in b:
    sign = '''    signingConfigs {
        release {
            storeFile file(System.getenv("KEYSTORE_FILE"))
            storePassword System.getenv("KEYSTORE_PASSWORD")
            keyAlias System.getenv("KEY_ALIAS")
            keyPassword System.getenv("KEY_PASSWORD")
        }
    }
'''
    b = b.replace('    buildTypes {', sign + '    buildTypes {', 1)
    b = re.sub(r'(buildTypes\s*\{\s*release\s*\{)', r'\1\n            signingConfig signingConfigs.release', b, count=1)
    print('release signing configured')
else:
    print('no keystore: release will not be signed')
open(bp, 'w', encoding='utf-8').write(b)
print('android patch done. min SDK 29, version 1.0.' + run)
