import { mountReleaseDiagrams } from "./release-diagrams.js";

const fileRoles = {
  "scripts/build-windows.ps1": "Builds and tests the x64 installer.",
  "scripts/build_environment.py": "Installs the locked tools and builds Alto.",
  "uv.lock": "Pins the Python dependencies and build tools.",
  "packaging/alto.spec": "Defines the executable, libraries, assets, and platform bundle.",
  "packaging/dependency_licenses.py": "Collects and verifies dependency notices.",
  "packaging/qt_sources.py": "Collects the matching Qt sources and writes the bundled notices.",
  "packaging/windows/alto.iss": "Defines Setup’s payload, runtime check, shortcuts, and uninstall behavior.",
  ".github/workflows/release.yml": "Signs and verifies the Windows installer before candidate assembly.",
  "packaging/windows/microsoft-components.txt": "Supplies the terms for Microsoft components in the compiled program."
};

const views = [
  {
    name: "Build inputs", anchor: "windows-build-inputs",
    summary: "The Windows build uses a clean source copy, pinned Python packages, a generated icon, and runtime requirements measured from the build machine.",
    steps: [
      {
        number: "1", title: "Copy checkout", detail: "robocopy → source",
        kind: "action", icon: "folder", files: ["scripts/build-windows.ps1"],
        caption: "The build copies the checkout into its work directory, skipping Git history, virtual environments, caches, and prior builds.",
      },
      {
        number: "2", title: "Prepare Python", detail: "uv.lock and the wheel",
        kind: "action", icon: "runtime", files: ["scripts/build_environment.py", "uv.lock"],
        caption: "The helper installs the locked runtime and packaging dependencies and builds Alto from the copied source.",
      },
      {
        number: "3", title: "Make the icon", detail: "icon.png → alto.ico",
        kind: "action", icon: "image", files: ["scripts/build-windows.ps1"],
        caption: "Pillow converts the application PNG to a multi-size Windows icon. PyInstaller embeds it in alto.exe and Inno Setup uses it for Setup.",
      },
      {
        number: "4", title: "Freeze Alto", detail: "alto.exe and _internal",
        kind: "action", icon: "app", files: ["packaging/alto.spec"],
        caption: "PyInstaller follows the launcher imports, collects Qt plugins and application assets, and writes a runnable folder.",
      },
      {
        number: "5", title: "Record DLLs", detail: "runtime.txt",
        kind: "artifact", icon: "notice", files: ["packaging/alto.spec", "scripts/build-windows.ps1"],
        caption: "The recipe omits the Microsoft runtime DLLs from the bundle and records the required redistributable DLL names and minimum version. The build passes these values to Inno Setup.",
      },
      {
        number: "6", title: "Gather notices", detail: "licenses and Qt sources",
        kind: "action", icon: "license", files: ["packaging/dependency_licenses.py", "packaging/qt_sources.py", "scripts/build-windows.ps1"],
        caption: "Dependency notices go under licenses in the frozen folder. The matching Qt source downloads and Windows package inventory are separate release artifacts.",
      },
    ],
  },
  {
    name: "Systems diagram", anchor: "windows-systems-diagram",
    pairedInputs: true,
    summary: "The frozen app and the installer recipe feed the compiler. Follow the setup executable from the build machine through signing to the learner’s download.",
    steps: [
      {
        number: "1", title: "Frozen program", detail: "alto.exe + _internal",
        kind: "artifact", icon: "app", files: ["packaging/alto.spec"],
        caption: "PyInstaller supplies the executable, Python and Qt libraries, assets, and metadata. Notice helpers add the licenses directory.",
      },
      {
        number: "2", title: "Setup recipe", detail: "alto.iss + license files",
        kind: "artifact", icon: "notice", files: ["packaging/windows/alto.iss"],
        caption: "The recipe describes which files to embed and which shortcuts to create. Compile-time inputs also supply the icon, terms, version, and runtime requirements.",
      },
      {
        number: "3", title: "Inno compiler", detail: "ISCC.exe",
        kind: "action", icon: "runtime", files: ["scripts/build-windows.ps1", "packaging/windows/alto.iss"],
        caption: "The compiler reads the recipe and compresses the files from the frozen folder with solid LZMA2 compression.",
      },
      {
        number: "4", title: "Tested installer", detail: "x64 setup executable",
        kind: "artifact", icon: "archive", files: ["scripts/build-windows.ps1"],
        caption: "The build installs and tests the setup executable, checks updates, and exercises both uninstall choices. The full filename is alto-<version>-windows-x64-setup.exe.",
      },
      {
        number: "5", title: "Release signing", detail: "Microsoft Artifact Signing",
        kind: "action", icon: "license", files: [".github/workflows/release.yml"],
        caption: "The release job signs the tested executable, verifies its Authenticode signature and timestamp, then installs the signed copy and runs its self-test.",
      },
      {
        number: "6", title: "Release download", detail: "Signed setup executable",
        kind: "artifact", icon: "archive", files: [".github/workflows/release.yml"],
        caption: "The candidate collects the signed installer. The learner downloads one .exe and runs it to install Alto.",
      },
    ],
  },
  {
    name: "Installer contents", anchor: "windows-contents",
    panel: document.getElementById("windows-files"),
  },
  {
    name: "Assembly steps", anchor: "windows-assembly-steps",
    summary: "The package build checks the frozen program before compiling Setup, then exercises the installer on a Windows runner.",
    steps: [
      {
        number: "1", title: "Check runtime", detail: "DLL list and version",
        kind: "action", icon: "runtime", files: ["scripts/build-windows.ps1"],
        caption: "The script checks the version served by Microsoft and confirms the redistributable DLLs were left out of the frozen app.",
      },
      {
        number: "2", title: "Prepare terms", detail: "license.txt",
        kind: "action", icon: "license", files: ["scripts/build-windows.ps1", "packaging/windows/microsoft-components.txt"],
        caption: "The wizard’s license file combines Alto’s LICENSE with microsoft-components.txt.",
      },
      {
        number: "3", title: "Test frozen app", detail: "Version and self-test",
        kind: "action", icon: "app", files: ["scripts/build-windows.ps1"],
        caption: "Before packaging, the build verifies the version metadata, runs the self-test, and checks that the offscreen application stays open.",
      },
      {
        number: "4", title: "Compile Setup", detail: "ISCC.exe + alto.iss",
        kind: "action", icon: "shell", files: ["scripts/build-windows.ps1", "packaging/windows/alto.iss"],
        caption: "The build supplies the frozen source directory, output directory, release version, icon, license text, and runtime requirements to ISCC.",
      },
      {
        number: "5", title: "Test install", detail: "Install, run, and update",
        kind: "action", icon: "app", files: ["scripts/build-windows.ps1"],
        caption: "The build installs into a test directory, checks the installed app, and exercises an in-place update using the same application ID.",
      },
      {
        number: "6", title: "Test removal", detail: "Keep or purge user data",
        kind: "action", icon: "folder", files: ["scripts/build-windows.ps1", ".github/workflows/release.yml"],
        caption: "The uninstaller tests cover preserving practice data and explicitly purging it. The release workflow receives the tested installer for signing.",
      },
    ],
  },
  {
    name: "Inno Setup", anchor: "windows-inno-setup",
    reference: document.getElementById("windows-compiler"),
    summary: "The sections of alto.iss determine what the setup executable contains and what it will do on the learner’s computer.",
    steps: [
      {
        number: "1", title: "Setup identity", detail: "[Setup] · AppId",
        kind: "artifact", icon: "notice", files: ["packaging/windows/alto.iss"],
        caption: "The stable AppId lets later installers find the existing installation. The default is a per-user installation in Programs under LocalAppData.",
      },
      {
        number: "2", title: "Payload files", detail: "[Files] · SourceDir",
        kind: "artifact", icon: "folder", files: ["packaging/windows/alto.iss"],
        caption: "The recursive file rule includes the frozen folder. Additional rules place LICENSE and THIRD_PARTY_NOTICES.md at the app root and Microsoft’s terms under licenses.",
      },
      {
        number: "3", title: "Shortcut rules", detail: "[Icons] and [Tasks]",
        kind: "artifact", icon: "app", files: ["packaging/windows/alto.iss"],
        caption: "The required Start menu shortcut and optional desktop shortcut both target {app}\\alto.exe.",
      },
      {
        number: "4", title: "Runtime check", detail: "[Code] · RuntimeReady",
        kind: "artifact", icon: "runtime", files: ["packaging/windows/alto.iss"],
        caption: "Setup compares the installed System32 runtime files against the recorded minimum version and obtains Microsoft’s redistributable when needed.",
      },
      {
        number: "5", title: "Compression", detail: "Solid LZMA2",
        kind: "action", icon: "archive", files: ["packaging/windows/alto.iss"],
        caption: "Inno Setup embeds the compressed payload and installation logic in one executable. The Microsoft redistributable remains a conditional download.",
      },
      {
        number: "6", title: "Output file", detail: "dist directory",
        kind: "artifact", icon: "archive", files: ["packaging/windows/alto.iss", "scripts/build-windows.ps1"],
        caption: "OutputBaseFilename supplies the platform and version. The build looks for dist\\alto-<version>-windows-x64-setup.exe before testing.",
      },
    ],
  },
  {
    name: "Installation", anchor: "windows-installation",
    reference: document.getElementById("windows-install-paths"),
    legend: ["Installation action", "File or directory"],
    summary: "Run Setup to install for the current account. Windows discovers the Start menu shortcut and follows its target when the learner selects Alto.",
    steps: [
      {
        number: "1", title: "Open Setup", detail: "Downloaded .exe",
        kind: "artifact", icon: "archive", files: ["packaging/windows/alto.iss"],
        caption: "Double-click alto-<version>-windows-x64-setup.exe and follow the wizard. Setup presents the license and defaults to a per-user application directory.",
      },
      {
        number: "2", title: "Check runtime", detail: "Visual C++ v14, x64",
        kind: "action", icon: "runtime", files: ["packaging/windows/alto.iss"],
        caption: "If a required DLL is missing or too old, Setup downloads vc_redist.x64.exe from Microsoft, verifies the Microsoft signature, and requests elevation for the redistributable. An adequate installed runtime satisfies the check.",
      },
      {
        number: "3", title: "Extract files", detail: "LocalAppData → Programs",
        kind: "action", icon: "folder", files: ["packaging/windows/alto.iss"],
        caption: "Setup decompresses the payload into the chosen Alto folder. The interpreter, Qt libraries, and assets are installed alongside alto.exe under _internal.",
      },
      {
        number: "4", title: "Create shortcut", detail: "Start menu → Alto.lnk",
        kind: "action", icon: "app", files: ["packaging/windows/alto.iss"],
        caption: "Inno Setup writes Alto.lnk in the current user’s Start menu Programs folder, with the installed alto.exe as its target. The desktop shortcut is an unchecked option.",
      },
      {
        number: "5", title: "Uninstall entry", detail: "Settings → Apps",
        kind: "artifact", icon: "notice", files: ["packaging/windows/alto.iss", "scripts/build-windows.ps1"],
        caption: "Inno Setup records the app and its uninstaller under the current user’s Uninstall registry key. Windows can then list Alto in Installed apps.",
      },
      {
        number: "6", title: "Launch Alto", detail: "Alto.lnk → alto.exe",
        kind: "action", icon: "app", files: ["packaging/windows/alto.iss"],
        caption: "Selecting Alto in Start resolves the shortcut and starts the executable in the installation folder. The uninstall record serves Windows Settings.",
      },
    ],
  },
];

mountReleaseDiagrams(document.getElementById("windows-diagrams"), views, fileRoles);
