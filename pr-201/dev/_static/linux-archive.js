import { mountReleaseDiagrams } from "./release-diagrams.js";

function drawInstallation(graph, compact) {
  graph.setAttribute("viewBox", compact ? "0 0 320 808" : "0 0 800 460");
  const template = document.getElementById(compact ? "install-graph-narrow" : "install-graph-wide");
  const artwork = template.content.querySelector("svg").cloneNode(true);
  graph.replaceChildren(...artwork.children);
}

const fileRoles = {
  "scripts/build-linux.sh": "Assembles the archive and checks the installed copy.",
  "scripts/build_environment.py": "Installs the locked packages and builds Alto in a clean environment.",
  "packaging/alto.spec": "Defines the executable, bundled runtime, and application assets.",
  "packaging/linux/install.sh": "Installs Alto from the extracted download.",
  "packaging/dependency_licenses.py": "Collects and verifies notices for the bundled dependencies.",
  "packaging/qt_sources.py": "Collects matching Qt sources and writes their notices.",
  "packaging/linux_libraries.py": "Identifies the bundled Ubuntu libraries and collects notices and sources.",
  "pyproject.toml": "Supplies the release version for the name of the folder and archive.",
  "packaging/linux/README.txt": "Supplies installation instructions for the download.",
  "THIRD_PARTY_NOTICES.md": "Credits the third-party components shipped with Alto.",
  "alto/assets/icon-256.png": "Supplies the smaller of the two application menu icons."
};

const views = [
  {
    name: "Build inputs",
    summary: "Follow the build from the repository checkout to the checked application folder. The next diagram shows which files the installer needs alongside it.",
    steps: [
      {
        number: "1",
        title: "Copy the source",
        detail: "$WORK/source/",
        kind: "action",
        files: ["scripts/build-linux.sh"],
        caption: "The script streams a copy of the checkout into its build directory. It skips Git history, the virtual environment, and earlier build outputs."
      },
      {
        number: "2",
        title: "Prepare Python",
        detail: "Pinned interpreter and wheels",
        kind: "action",
        files: ["scripts/build_environment.py"],
        caption: "The release runner supplies the pinned Python. The helper uses uv.lock to install runtime and packaging dependencies, including PySide6 and PyInstaller. It then builds and installs Alto from the source copy."
      },
      {
        number: "3",
        title: "Trace imports",
        detail: "Launcher and modules",
        kind: "action",
        files: ["packaging/alto.spec"],
        caption: "PyInstaller starts at packaging/launcher.py and follows its imports. The recipe explicitly includes modules loaded by name, such as _cffi_backend."
      },
      {
        number: "4",
        title: "Collect files",
        detail: "Qt, assets, and libraries",
        kind: "action",
        files: ["packaging/alto.spec"],
        caption: "Hooks collect the Qt libraries and plugins. The recipe adds Alto’s fonts, icons, recordings, and package metadata. It records the shared libraries PyInstaller takes from the Ubuntu build machine."
      },
      {
        number: "5",
        title: "Frozen application",
        detail: "$WORK/dist/alto/",
        kind: "artifact",
        files: ["packaging/alto.spec"],
        caption: "PyInstaller writes the alto executable beside _internal/, which holds runtime libraries and application data."
      },
      {
        number: "6",
        title: "Add notices and test",
        detail: "Ready for staging",
        kind: "action",
        files: ["scripts/build-linux.sh", "packaging/dependency_licenses.py", "packaging/qt_sources.py", "packaging/linux_libraries.py"],
        caption: "The helpers gather license notices from installed wheels, Ubuntu packages, and upstream sources. The script copies Alto’s license and credits, checks the executable’s version and self-test, launches it offscreen, and checks the X11 plugin’s library dependencies."
      }
    ],
    anchor: "build-inputs"
  },
  { name: "Systems diagram", anchor: "systems-diagram", panel: document.getElementById("archive-system") },
  { name: "Archive contents", anchor: "archive-contents", panel: document.getElementById("linux-archive-contents") },
  {
    name: "Assembly steps",
    summary: "The script assembles one versioned directory. Its alto/ subdirectory becomes the installed app. The files beside it support installation and identify what the download contains.",
    steps: [
      {
        number: "1",
        title: "Staging folder",
        detail: "$WORK/$NAME/",
        kind: "artifact",
        files: ["scripts/build-linux.sh", "pyproject.toml"],
        caption: "The script creates a staging folder and its icons/ subdirectory. NAME combines alto, the version from pyproject.toml, linux, and the architecture from uname -m."
      },
      {
        number: "2",
        title: "Move the app",
        detail: "alto/",
        kind: "action",
        files: ["scripts/build-linux.sh"],
        caption: "Move the complete frozen folder into the staging folder as alto/. It contains the alto executable, _internal/, licenses/, LICENSE, and THIRD_PARTY_NOTICES.md."
      },
      {
        number: "3",
        title: "Copy installer files",
        detail: "install.sh and README.txt",
        kind: "action",
        files: ["scripts/build-linux.sh", "packaging/linux/install.sh", "packaging/linux/README.txt"],
        caption: "Copy both files from packaging/linux/ to the staging folder. After extraction, the user can read the instructions and run the installer from that directory."
      },
      {
        number: "4",
        title: "Copy notices",
        detail: "License and credits",
        kind: "action",
        files: ["scripts/build-linux.sh", "THIRD_PARTY_NOTICES.md"],
        caption: "Copy LICENSE and THIRD_PARTY_NOTICES.md from the checkout root. These top-level copies are readable immediately after extraction. The copies under alto/ stay with the installed app."
      },
      {
        number: "5",
        title: "Copy menu icons",
        detail: "icons/",
        kind: "action",
        files: ["scripts/build-linux.sh", "alto/assets/icon-256.png"],
        caption: "Copy alto/assets/icon-256.png and alto/assets/icon.png into icons/. The installer uses them for the desktop menu entry."
      },
      {
        number: "6",
        title: "Archive input",
        detail: "One versioned folder",
        kind: "artifact",
        files: ["scripts/build-linux.sh"],
        caption: "The staged folder now holds alto/, icons/, install.sh, README.txt, LICENSE, and THIRD_PARTY_NOTICES.md. The Python package inventory, Qt sources, and Linux library source archive are separate build outputs under dist/."
      }
    ],
    anchor: "assembly-steps"
  },
  {
    reference: document.getElementById("archive-command"),
    name: "Tar and gzip",
    summary: "One command creates the tar stream and compresses it. The last two steps check the completed download and write its checksum.",
    steps: [
      {
        number: "1",
        title: "Select the folder",
        detail: "-C \"$WORK\"  \"$NAME\"",
        kind: "action",
        files: ["scripts/build-linux.sh"],
        caption: "The -C option tells tar to start in the work directory. The final argument selects the versioned staging folder, so extracted paths start with that folder’s name."
      },
      {
        number: "2",
        title: "Create the archive",
        detail: "tar -c",
        kind: "action",
        files: ["scripts/build-linux.sh"],
        caption: "Tar walks the staged folder recursively. It serializes file names, directory structure, metadata, and file contents into a single stream."
      },
      {
        number: "3",
        title: "Compress the stream",
        detail: "gzip via -z",
        kind: "action",
        files: ["scripts/build-linux.sh"],
        caption: "The -z flag compresses the tar stream with gzip as tar writes it. Both operations happen in the same invocation."
      },
      {
        number: "4",
        title: "Linux download",
        detail: "dist/$NAME.tar.gz",
        kind: "artifact",
        files: ["scripts/build-linux.sh", "pyproject.toml"],
        caption: "The -f argument names the output file in the repository’s dist/ directory. For version 0.0.4 on x86-64, the filename is alto-0.0.4-linux-x86_64.tar.gz."
      },
      {
        number: "5",
        title: "Test the download",
        detail: "Extract and install",
        kind: "action",
        files: ["scripts/build-linux.sh", "packaging/linux/install.sh"],
        caption: "Extract the archive into a fresh folder. Install the app into a temporary prefix, run its self-test, and verify the notices and accompanying sources."
      },
      {
        number: "6",
        title: "Archive checksum",
        detail: "$NAME.tar.gz.sha256",
        kind: "artifact",
        files: ["scripts/build-linux.sh"],
        caption: "After verification, sha256sum reads the completed download and writes a checksum file beside it in dist/."
      }
    ],
    anchor: "tar-and-gzip"
  },
  {
    reference: document.getElementById("installation-reference"),
    legend: ["Installer or desktop launcher", "Files or directories"],
    draw: drawInstallation,
    name: "Installation",
    summary: "Extract the download and run its installer. Follow both branches to see how the program reaches disk and how the desktop discovers and launches it.",
    steps: [
      {
        title: "Linux download",
        caption: "Start in the directory containing the downloaded archive. The filename identifies the release version and the processor architecture. The commands below use version 0.0.4 on x86-64 as an example.",
        files: ["packaging/linux/README.txt"]
      },
      {
        title: "Extracted folder",
        caption: "tar -xzf decompresses the gzip stream and recreates its directory tree in the current directory. You can also use Extract Here in a file manager. Open the resulting versioned folder to find install.sh alongside alto/ and icons/.",
        files: ["packaging/linux/README.txt"]
      },
      {
        title: "User installer",
        caption: "Run sh install.sh install from that folder. The script installs for the current user. It stages a copy of alto/ beside the final destination, then moves it into place. The download can be deleted after installation.",
        files: ["packaging/linux/install.sh"]
      },
      {
        title: "Installed program",
        caption: "The executable, runtime, assets, and licenses move together as one installed copy. The installer adds an uninstaller and records the installation paths, then creates two symbolic links under ~/.local/bin/.",
        files: ["packaging/linux/install.sh"]
      },
      {
        title: "Desktop files",
        caption: "The installer writes alto.desktop in the user’s applications directory and copies both PNGs into the hicolor icon theme as alto.png. It calls update-desktop-database if available and refreshes an existing icon cache when gtk-update-icon-cache is available.",
        files: ["packaging/linux/install.sh"]
      },
      {
        title: "Desktop launcher",
        caption: "The desktop environment discovers alto.desktop among the user’s application entries, displays Name=Alto, and resolves Icon=alto through the icon theme. Selecting Alto starts the executable at the absolute path in Exec. This works even if ~/.local/bin is outside the shell’s PATH.",
        files: ["packaging/linux/install.sh"]
      }
    ],
    anchor: "installation"
  }
];

mountReleaseDiagrams(document.getElementById("linux-archive-diagrams"), views, fileRoles);
