import { mountReleaseDiagrams } from "./release-diagrams.js";

const fileRoles = {
  ".github/workflows/release.yml": "Starts the candidate build and handles version tags.",
  "pyproject.toml": "Sets the release version.",
  "CHANGELOG.md": "Supplies the release notes for that version.",
  "scripts/changelog_section.py": "Finds and extracts the matching changelog entry.",
  "scripts/sign_release.py": "Signs the checksum inventory and checks the signature.",
  ".github/workflows/build-packages.yml": "Runs the Linux and Windows builds and package tests.",
  ".github/workflows/package.yml": "Runs the macOS build and submits the disk image for notarization.",
  "scripts/download-candidate.sh": "Retrieves the candidate named in the tag and checks its origin and contents.",
  "scripts/publish-candidate.sh": "Stages assets, checks their hashes, and publishes the release.",
  "packaging/alto.spec": "Defines the launcher, libraries, and assets in each bundle.",
  "packaging/launcher.py": "Starts Alto from the frozen executable.",
  "scripts/build_environment.py": "Installs locked dependencies and records the installed versions.",
  "packaging/python-version": "Pins the Python interpreter for the native builds.",
  "uv.lock": "Pins the dependency versions installed by the build.",
  "scripts/build-linux.sh": "Builds the Linux archive and tests installation.",
  "packaging/linux/install.sh": "Installs or removes Alto from the unpacked archive.",
  "packaging/linux_libraries.py": "Collects source packages for the bundled Linux system libraries.",
  "scripts/build-windows.ps1": "Builds the Windows installer and tests installation and removal.",
  "packaging/windows/alto.iss": "Defines the installer compiled by Inno Setup.",
  "scripts/build-macos.sh": "Builds the app bundle and disk image.",
  "packaging/macos/check_bundle.py": "Checks the packaged app, including the copy mounted from the notarized image.",
  "packaging/qt_sources.py": "Collects matching Qt and PySide/Shiboken sources for the native packages.",
  "alto/selfupdate.py": "Downloads the inventory, signature, and platform update and runs the checks.",
  "alto/updates.py": "Defines the trusted public keys and verifies the inventory signature."
};

const views = [
  {
    name: "Release sequence",
    summary: "The manual Release run builds and signs a candidate. After review, the tag starts a separate run that promotes those exact files.",
    parallel: false,
    steps: [
      {
        number: "1", title: "Dispatch Release",
        detail: "Versioned main", kind: "action",
        files: [".github/workflows/release.yml", "pyproject.toml", "CHANGELOG.md"],
        caption: "A maintainer starts the Release workflow on the main commit that contains the intended version and changelog entry.",
      },
      {
        number: "2", title: "Run preflight",
        detail: "Changelog + signing key", kind: "action",
        files: ["scripts/changelog_section.py", "scripts/sign_release.py"],
        caption: "Actions reads the version from pyproject.toml, finds its changelog entry, and signs a probe to confirm the update signing key works.",
      },
      {
        number: "3", title: "Build packages",
        detail: "Three native runners", kind: "action",
        files: [".github/workflows/build-packages.yml", ".github/workflows/package.yml"],
        caption: "Linux, Windows, and macOS produce and test native packages. The Native builds diagram shows how each platform finishes its download.",
      },
      {
        number: "4", title: "Release candidate",
        detail: "Signed file inventory", kind: "artifact",
        files: ["scripts/sign_release.py", ".github/workflows/release.yml"],
        caption: "Actions collects the verified downloads, source archives, source commit, and package versions. It signs SHA256SUMS and uploads the release-candidate artifact.",
      },
      {
        number: "5", title: "Review and tag",
        detail: "Artifact ID + ZIP digest", kind: "action",
        files: [".github/workflows/release.yml", "scripts/download-candidate.sh"],
        caption: "The maintainer reviews the candidate and pushes an annotated version tag on its source commit. The annotation identifies the reviewed artifact.",
      },
      {
        number: "6", title: "GitHub Release",
        detail: "Verified downloads", kind: "artifact",
        files: ["scripts/publish-candidate.sh"],
        caption: "The tag-triggered run downloads the reviewed candidate, verifies its contents, and publishes the draft after checking the released assets.",
      },
    ],
  },
  {
    name: "Native builds",
    summary: "All three platforms use the shared PyInstaller recipe. The three native builds run in parallel. The candidate collects their verified outputs.",
    parallel: true,
    steps: [
      {
        number: "1", title: "Shared recipe",
        detail: "Locked tools + Alto source", kind: "action",
        files: ["packaging/alto.spec", "packaging/launcher.py", "scripts/build_environment.py", "packaging/python-version", "uv.lock"],
        caption: "Each native runner installs the locked runtime and build tools and freezes Alto with packaging/alto.spec. The bundle includes Python, Qt, and application assets.",
      },
      {
        number: "2a", title: "Linux x86-64",
        detail: "Archive · .tar.gz", kind: "action",
        files: ["scripts/build-linux.sh", "packaging/linux/install.sh", "packaging/linux_libraries.py"],
        caption: "Ubuntu 22.04 packages the app and install script, checks the frozen app, and exercises installation and profile upgrade. Linux library sources accompany the archive.",
      },
      {
        number: "2b", title: "Windows x64",
        detail: "Installer · .exe", kind: "action",
        files: ["scripts/build-windows.ps1", "packaging/windows/alto.iss", ".github/workflows/release.yml"],
        caption: "Inno Setup creates the installer. The release signs and timestamps the tested installer, verifies Authenticode, then installs it and runs the self-test.",
      },
      {
        number: "2c", title: "macOS arm64",
        detail: "Disk image · .dmg", kind: "action",
        files: ["scripts/build-macos.sh", ".github/workflows/package.yml", "packaging/macos/check_bundle.py"],
        caption: "The Mac build signs the app and disk image with Developer ID. Apple notarizes the image, then the workflow staples the ticket and checks Gatekeeper acceptance.",
      },
      {
        number: "3", title: "Candidate assembly",
        detail: "Three desktop downloads", kind: "artifact",
        files: [".github/workflows/release.yml", "packaging/qt_sources.py"],
        caption: "The candidate job gathers the Linux archive, signed Windows installer, and notarized Mac image together with sources and per-platform package inventories.",
      },
    ],
  },
  {
    name: "Tag verification",
    summary: "The annotated tag ties publication to a specific successful build. The ZIP digest verifies the whole artifact. The signed inventory identifies the individual files.",
    parallel: false,
    steps: [
      {
        number: "1", title: "Annotated tag",
        detail: "v<version> on commit", kind: "artifact",
        files: ["scripts/download-candidate.sh", "pyproject.toml"],
        caption: "The publisher checks that the tag is annotated and matches the package version. It reads the candidate artifact ID and ZIP SHA-256 from the tag annotation.",
      },
      {
        number: "2", title: "Check origin",
        detail: "Successful run on main", kind: "action",
        files: ["scripts/download-candidate.sh", ".github/workflows/release.yml"],
        caption: "Actions verifies the artifact name, expiry, digest, and commit, then checks that it came from a successful manual Release run on main.",
      },
      {
        number: "3", title: "Verify contents",
        detail: "ZIP, commit, file hashes", kind: "action",
        files: ["scripts/download-candidate.sh"],
        caption: "The publisher hashes the downloaded ZIP, checks SOURCE-COMMIT, and compares the candidate files with SHA256SUMS. It also requires the signature file.",
      },
      {
        number: "4", title: "Stage the draft",
        detail: "Uploads and source links", kind: "action",
        files: ["scripts/publish-candidate.sh"],
        caption: "Assets are staged in a GitHub release draft. A Qt or PySide/Shiboken source archive can link to an earlier published copy with the same filename and SHA-256 digest.",
      },
      {
        number: "5", title: "Publish release",
        detail: "Matching asset hashes", kind: "action",
        files: ["scripts/publish-candidate.sh"],
        caption: "The publisher compares the candidate inventory with the uploaded and reused assets. Once they match, it publishes the release with its source download links.",
      },
      {
        number: "6", title: "Updater verification",
        detail: "Signature, then download", kind: "action",
        files: ["alto/selfupdate.py", "alto/updates.py"],
        caption: "Alto’s updater authenticates SHA256SUMS with the Ed25519 signature and uses the signed checksum to verify the learner’s platform download.",
      },
    ],
  },
];

mountReleaseDiagrams(document.getElementById("release-diagrams"), views, fileRoles);
