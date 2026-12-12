import { mountReleaseDiagrams } from "./release-diagrams.js";

const fileRoles = {
  "scripts/build-macos.sh": "Builds and tests the Apple Silicon app and creates the release image.",
  "scripts/build_environment.py": "Installs the locked tools and builds Alto.",
  "packaging/alto.spec": "Defines the executable, libraries, assets, and platform bundle.",
  "packaging/dependency_licenses.py": "Collects and verifies dependency notices.",
  "packaging/qt_sources.py": "Collects the matching Qt sources and writes the bundled notices.",
  "packaging/macos/check_bundle.py": "Checks bundle assets, native dependencies, and source notices.",
  ".github/workflows/package.yml": "Notarizes the disk image and checks the mounted app."
};

const views = [
  {
    name: "Build inputs", anchor: "macos-build-inputs",
    summary: "The Apple Silicon runner turns the locked Python environment and repository assets into a signed application bundle.",
    steps: [
      {
        number: "1", title: "Prepare Python", detail: "Apple Silicon runner",
        kind: "action", icon: "runtime", files: ["scripts/build-macos.sh", "scripts/build_environment.py"],
        caption: "The script requires Darwin arm64 and prepares a clean environment with the locked packages and Alto wheel.",
      },
      {
        number: "2", title: "Freeze Alto", detail: "PyInstaller · alto.spec",
        kind: "action", icon: "app", files: ["packaging/alto.spec"],
        caption: "The shared recipe traces packaging/launcher.py and collects Python modules, native dependencies, Qt plugins, and Alto’s assets.",
      },
      {
        number: "3", title: "Gather notices", detail: "LICENSE and licenses/",
        kind: "action", icon: "license", files: ["packaging/alto.spec", "packaging/dependency_licenses.py", "packaging/qt_sources.py"],
        caption: "The recipe collects dependency and Qt notices before BUNDLE seals the app. Matching Qt source archives are kept separately.",
      },
      {
        number: "4", title: "Bundle metadata", detail: "Contents/Info.plist",
        kind: "artifact", icon: "notice", files: ["packaging/alto.spec"],
        caption: "The recipe sets the bundle identifier to io.github.altosaurus.alto and supplies the version and application icon. PyInstaller writes the bundle metadata.",
      },
      {
        number: "5", title: "Signed app", detail: "Alto.app",
        kind: "artifact", icon: "app", files: ["packaging/alto.spec", "scripts/build-macos.sh"],
        caption: "The release uses a Developer ID Application identity when building the bundle, including its native code.",
      },
      {
        number: "6", title: "Check the app", detail: "arm64 and self-test",
        kind: "action", icon: "runtime", files: ["scripts/build-macos.sh", "packaging/macos/check_bundle.py"],
        caption: "The build verifies the signature, architecture, resources, and source notices. It runs the self-test and launches Alto with a temporary profile.",
      },
    ],
  },
  {
    name: "Systems diagram", anchor: "macos-systems-diagram",
    pairedInputs: true,
    summary: "The tested app and an Applications link meet in one staging directory. The disk-image tool packages that directory, and Apple’s notary service checks the signed download.",
    steps: [
      {
        number: "1", title: "Checked bundle", detail: "Alto.app",
        kind: "artifact", icon: "app", files: ["scripts/build-macos.sh", "packaging/alto.spec"],
        caption: "The checked app contains the executable, runtime frameworks, resources, and Info.plist.",
      },
      {
        number: "2", title: "Destination link", detail: "Applications link",
        kind: "artifact", icon: "folder", files: ["scripts/build-macos.sh"],
        caption: "The script creates a symbolic link named Applications pointing to /Applications. Finder displays it beside the app on the mounted volume.",
      },
      {
        number: "3", title: "Stage volume", detail: "disk-image/",
        kind: "action", icon: "folder", files: ["scripts/build-macos.sh"],
        caption: "The build moves the tested Alto.app into the staging directory and puts the Applications link beside it.",
      },
      {
        number: "4", title: "Create image", detail: "hdiutil create",
        kind: "action", icon: "archive", files: ["scripts/build-macos.sh"],
        caption: "hdiutil takes the whole staging folder as input and writes a compressed, read-only HFS+ image with the volume name Alto.",
      },
      {
        number: "5", title: "Sign and notarize", detail: "Developer ID and notary",
        kind: "action", icon: "license", files: ["scripts/build-macos.sh", ".github/workflows/package.yml"],
        caption: "The build signs the image. The workflow submits the DMG to Apple, waits for acceptance, and staples the returned ticket to the image.",
      },
      {
        number: "6", title: "Release download", detail: "macos-arm64.dmg",
        kind: "artifact", icon: "archive", files: [".github/workflows/package.yml"],
        caption: "The workflow mounts the finished DMG and verifies the app inside it. The release filename is alto-<version>-macos-arm64.dmg.",
      },
    ],
  },
  {
    name: "Disk image contents", anchor: "macos-contents",
    panel: document.getElementById("macos-files"),
  },
  {
    name: "Assembly steps", anchor: "macos-assembly-steps",
    summary: "The build exercises a round trip through a test ZIP before staging the release disk image.",
    steps: [
      {
        number: "1", title: "Build the app", detail: "dist/Alto.app",
        kind: "action", icon: "app", files: ["packaging/alto.spec", "scripts/build-macos.sh"],
        caption: "PyInstaller assembles the bundle, with its executable in Contents/MacOS and its data under Contents/Resources.",
      },
      {
        number: "2", title: "Test ZIP", detail: "ditto round trip",
        kind: "action", icon: "archive", files: ["scripts/build-macos.sh"],
        caption: "ditto archives and extracts the bundle, preserving executable permissions and framework symlinks. The extracted copy is used for the remaining checks.",
      },
      {
        number: "3", title: "Verify bundle", detail: "codesign, lipo, self-test",
        kind: "action", icon: "license", files: ["scripts/build-macos.sh", "packaging/macos/check_bundle.py"],
        caption: "The script checks the signature, arm64 executable, assets, and library references, then launches the app and runs replacement checks.",
      },
      {
        number: "4", title: "Stage disk image", detail: "Alto.app + Applications",
        kind: "action", icon: "folder", files: ["scripts/build-macos.sh"],
        caption: "For a release build, the script moves the tested app to the staging folder and creates the link to /Applications.",
      },
      {
        number: "5", title: "Build and sign", detail: "HFS+ · UDZO",
        kind: "action", icon: "archive", files: ["scripts/build-macos.sh"],
        caption: "hdiutil creates the compressed image. codesign signs the DMG with a timestamp and verifies its signature.",
      },
      {
        number: "6", title: "Release checks", detail: "Staple, mount, assess",
        kind: "action", icon: "license", files: [".github/workflows/package.yml"],
        caption: "After notarization, the workflow verifies the ticket, checks Gatekeeper assessments for both the image and the mounted app, and runs the mounted executable’s self-test.",
      },
    ],
  },
  {
    name: "Disk image", anchor: "macos-image-format",
    reference: document.getElementById("macos-compiler"),
    summary: "The public DMG captures the layout Finder shows when a learner opens the download.",
    steps: [
      {
        number: "1", title: "Source folder", detail: "-srcfolder",
        kind: "artifact", icon: "folder", files: ["scripts/build-macos.sh"],
        caption: "The input directory holds the complete signed Alto.app and the Applications symbolic link.",
      },
      {
        number: "2", title: "Volume name", detail: "-volname Alto",
        kind: "artifact", icon: "notice", files: ["scripts/build-macos.sh"],
        caption: "hdiutil names the filesystem Alto. Finder shows this volume name when the image is mounted.",
      },
      {
        number: "3", title: "Filesystem", detail: "-fs HFS+",
        kind: "artifact", icon: "runtime", files: ["scripts/build-macos.sh"],
        caption: "The build asks hdiutil to make an HFS+ filesystem inside the image.",
      },
      {
        number: "4", title: "Image format", detail: "-format UDZO",
        kind: "artifact", icon: "archive", files: ["scripts/build-macos.sh"],
        caption: "UDZO stores the disk image in compressed, read-only form. Opening the file mounts a volume with the staged contents.",
      },
      {
        number: "5", title: "Sign the image", detail: "codesign --timestamp",
        kind: "action", icon: "license", files: ["scripts/build-macos.sh"],
        caption: "The script signs the finished DMG with the Developer ID Application identity and verifies the signature before copying it to dist/.",
      },
      {
        number: "6", title: "Stapled ticket", detail: "notarytool and stapler",
        kind: "action", icon: "license", files: [".github/workflows/package.yml"],
        caption: "Apple checks the signed image. The workflow staples and validates the ticket, then verifies the mounted release contents.",
      },
    ],
  },
  {
    name: "Installation", anchor: "macos-installation",
    reference: document.getElementById("macos-install-paths"),
    legend: ["Installation action", "File or directory"],
    summary: "Finder mounts the download as a volume. Copying Alto.app into Applications installs the complete bundle that macOS opens.",
    steps: [
      {
        number: "1", title: "Open download", detail: "Apple Silicon .dmg",
        kind: "artifact", icon: "archive", files: ["scripts/build-macos.sh"],
        caption: "Double-click alto-<version>-macos-arm64.dmg. macOS mounts the image and Finder displays the Alto volume.",
      },
      {
        number: "2", title: "Mounted volume", detail: "Alto.app + Applications",
        kind: "artifact", icon: "folder", files: ["scripts/build-macos.sh"],
        caption: "The volume contains the signed app and a link to the Mac’s /Applications directory.",
      },
      {
        number: "3", title: "Copy the app", detail: "Drag Alto to Applications",
        kind: "action", icon: "folder", files: ["scripts/build-macos.sh"],
        caption: "Drop Alto.app on the Applications link. Finder copies the entire bundle to /Applications/Alto.app. Once the copy finishes, eject the Alto volume.",
      },
      {
        number: "4", title: "Discover the app", detail: "Launch Services",
        kind: "action", icon: "app", files: ["packaging/alto.spec"],
        caption: "Finder and Launch Services recognize the copied application bundle. Contents/Info.plist identifies it as io.github.altosaurus.alto and names its executable.",
      },
      {
        number: "5", title: "First open", detail: "Gatekeeper",
        kind: "action", icon: "license", files: [".github/workflows/package.yml"],
        caption: "When you open the downloaded app, macOS can check its developer signature and notarization and ask you to confirm the first launch.",
      },
      {
        number: "6", title: "Launch Alto", detail: "Contents/MacOS/alto",
        kind: "action", icon: "app", files: ["packaging/alto.spec", "scripts/build-macos.sh"],
        caption: "Open Alto from Applications or find it with Spotlight. macOS starts /Applications/Alto.app/Contents/MacOS/alto with the runtime and resources in the installed bundle.",
      },
    ],
  },
];

mountReleaseDiagrams(document.getElementById("macos-diagrams"), views, fileRoles);
