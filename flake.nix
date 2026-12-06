{
  description = "WFHelper, the unofficial Warframe companion (NixOS package)";

  inputs.nixpkgs.url = "github:NixOS/nixpkgs/nixos-unstable";

  outputs =
    { self, nixpkgs }:
    let
      # Bump both values together for each release. 2.1.2 is currently published
      # from SunlessDantes/WFHelper while the main repository is on 2.1.1; point
      # the URL back at WFHelper/WFHelper as soon as the release is there. Get
      # the hash with:
      #
      #   nix store prefetch-file --json \
      #     https://github.com/SunlessDantes/WFHelper/releases/download/v<version>/WFHelper-<version>.AppImage
      version = "2.1.2";
      appImageHash = "sha256-+MXM2WJ46UpihANt9JAxAeGmG5z3wQycwgZQC1Dd1Ps=";

      systems = [ "x86_64-linux" ];
      forAllSystems = f: nixpkgs.lib.genAttrs systems (system: f nixpkgs.legacyPackages.${system});

      # The Linux release is an Electron AppImage. NixOS cannot run those
      # directly (no FHS, and appimage-run adds a bubblewrap user namespace in
      # which /proc/<pid>/mem of the game is inaccessible), so unpack the image
      # and install the payload with correct RPATHs instead.
      mkPackage =
        pkgs:
        let
          src = pkgs.fetchurl {
            url = "https://github.com/SunlessDantes/WFHelper/releases/download/v${version}/WFHelper-${version}.AppImage";
            hash = appImageHash;
          };
          contents = pkgs.appimageTools.extract {
            pname = "wfhelper";
            inherit version src;
          };
        in
        pkgs.stdenv.mkDerivation {
          pname = "wfhelper";
          inherit version;

          dontUnpack = true;
          dontConfigure = true;
          dontBuild = true;

          nativeBuildInputs = with pkgs; [
            autoPatchelfHook
            makeWrapper
            # stdenv ships patchelf 0.15.2, which grows the program header table
            # over the _init function of sharp's bundled libvips-cpp.so (it sits
            # right behind the phdrs, with no slack). The library then dlopens
            # into zeroed memory and the app dies as soon as the riven OCR
            # loads. 0.19 relocates the new segments without touching .init;
            # preFixup forces the hook to use it.
            patchelfUnstable
          ];

          # Electron's runtime dependencies. autoPatchelfHook points the
          # prebuilt binary, .node modules and helper ELF files at these.
          buildInputs = with pkgs; [
            alsa-lib
            at-spi2-atk
            at-spi2-core
            cairo
            cups
            dbus
            expat
            gdk-pixbuf
            glib
            gtk3
            libdrm
            libgbm
            libGL
            libnotify
            libsecret
            libxkbcommon
            nspr
            nss
            pango
            systemd
            udev
            stdenv.cc.cc.lib
            libx11
            libxcomposite
            libxdamage
            libxext
            libxfixes
            libxrandr
            libxrender
            libxtst
            libxscrnsaver
          ];

          runtimeDependencies = with pkgs; [ libnotify ];

          installPhase = ''
            mkdir -p $out/bin $out/share/wfhelper $out/share/applications \
              $out/share/icons/hicolor/512x512/apps
            cp -a ${contents}/. $out/share/wfhelper/
            chmod -R u+w $out/share/wfhelper

            # koffi ships binaries for every OS and libc; the non-glibc ones are
            # unusable here and make autoPatchelfHook fail on musl/libc symbols.
            find $out/share/wfhelper/resources/app.asar.unpacked/node_modules/koffi/build/koffi \
              -mindepth 1 -maxdepth 1 -type d ! -name linux_x64 -exec rm -rf {} +

            # Ubuntu-era GTK 2 tray/gconf libraries bundled by the AppImage
            # builder. Nothing links them (Electron's tray uses the GTK 3
            # appindicator when present) and GTK 2 is gone from nixpkgs.
            rm -f $out/share/wfhelper/usr/lib/libappindicator.so.1 \
                  $out/share/wfhelper/usr/lib/libindicator.so.7 \
                  $out/share/wfhelper/usr/lib/libgconf-2.so.4

            # The AppImage's own entry, with Exec pointed at the wrapper below.
            sed -e 's|^Exec=.*|Exec=wfhelper %U|' ${contents}/wfhelper.desktop \
              > $out/share/applications/wfhelper.desktop
            install -Dm644 ${contents}/wfhelper.png \
              $out/share/icons/hicolor/512x512/apps/wfhelper.png

            # --no-sandbox: Electron's SUID sandbox cannot work from the
            # read-only store (upstream's own entry passes it for that reason).
            # --password-store=gnome-libsecret: keeps the warframe.market sign-in
            # in gnome-keyring instead of Electron's basic store.
            # prlimit --core=0: a crashing Electron process dumps ~10 GB of
            # mostly zeroed address space, which can stall the desktop for
            # minutes while systemd-coredump compresses it. Crashpad still
            # writes its own small minidumps.
            makeWrapper ${pkgs.util-linux}/bin/prlimit $out/bin/wfhelper \
              --add-flags "--core=0 --" \
              --add-flags "$out/share/wfhelper/wfhelper" \
              --add-flags "--no-sandbox --password-store=gnome-libsecret"
          '';

          preFixup = ''
            export PATH=${pkgs.patchelfUnstable}/bin:$PATH
          '';

          meta = {
            description = "Unofficial Warframe companion with inventory, market and overlay tools";
            homepage = "https://wfhelper.com";
            downloadPage = "https://github.com/WFHelper/WFHelper/releases";
            license = pkgs.lib.licenses.mit;
            platforms = [ "x86_64-linux" ];
            mainProgram = "wfhelper";
          };
        };
    in
    {
      packages = forAllSystems (pkgs: rec {
        wfhelper = mkPackage pkgs;
        default = wfhelper;
      });

      apps = forAllSystems (pkgs: {
        default = {
          type = "app";
          program = "${self.packages.${pkgs.stdenv.hostPlatform.system}.default}/bin/wfhelper";
        };
      });

      overlays.default = final: _prev: {
        wfhelper = mkPackage final;
      };

      # NixOS integration: installs the package and, by default, lifts Yama so
      # the inventory can be read from the running game. Turn allowGameMemory
      # off to keep the kernel default and use a JSON/AlecaFrame import instead.
      nixosModules.default =
        {
          config,
          lib,
          pkgs,
          ...
        }:
        let
          cfg = config.programs.wfhelper;
        in
        {
          options.programs.wfhelper = {
            enable = lib.mkEnableOption "WFHelper, the unofficial Warframe companion";

            allowGameMemory = lib.mkOption {
              type = lib.types.bool;
              default = true;
              description = ''
                Set kernel.yama.ptrace_scope to 0 so WFHelper can read the
                running game's memory for the inventory and mission tracking.
                This lets any program read the memory of your other processes;
                disable it to use the JSON or AlecaFrame import instead.
              '';
            };
          };

          config = lib.mkIf cfg.enable {
            environment.systemPackages = [
              self.packages.${pkgs.stdenv.hostPlatform.system}.default
            ];

            boot.kernel.sysctl."kernel.yama.ptrace_scope" = lib.mkIf cfg.allowGameMemory 0;
          };
        };
    };
}
