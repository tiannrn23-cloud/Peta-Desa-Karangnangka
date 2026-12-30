document.addEventListener("DOMContentLoaded", function () {
    function adjustMapSize() {
        if (typeof map !== "undefined") {
            map.invalidateSize();
        }
    }
    setTimeout(adjustMapSize, 400);
    window.addEventListener("resize", adjustMapSize);

    // Helper cari layer bebas nomor urut
    function findLayerByKeyword(keyword) {
        for (const key in window) {
            if (key.startsWith("layer_") && key.toLowerCase().includes(keyword.toLowerCase())) {
                const lyr = window[key];
                if (lyr && typeof lyr.getBounds === "function") return lyr;
            }
        }
        return null;
    }

    // ===== 1. LABEL TUNGGAL "KECAMATAN KEDUNGBANTENG" SAAT ZOOM OUT JAUH =====
    let kecamatanMarker = null;
    const zoomHint = document.getElementById("zoomHint");

    function updateZoomViewMode() {
        if (typeof map === "undefined") return;
        const z = map.getZoom();

        const lyrKec = findLayerByKeyword("KEL_DESA_PL");
        if (!kecamatanMarker && lyrKec) {
            const center = lyrKec.getBounds().getCenter();
            kecamatanMarker = L.marker(center, {
                interactive: false,
                icon: L.divIcon({
                    className: "",
                    html: '<div class="kecamatan-big-label">Kecamatan Kedungbanteng</div>',
                    iconSize: [210, 34],
                    iconAnchor: [105, 17]
                })
            });
        }

        // Jika zoom <= 13: hanya tampilkan nama Kecamatan
        if (z <= 13) {
            if (kecamatanMarker && !map.hasLayer(kecamatanMarker)) {
                map.addLayer(kecamatanMarker);
            }
            document.querySelectorAll(".leaflet-tooltip").forEach(function (el) {
                el.style.display = "none";
            });
            if (zoomHint) zoomHint.textContent = "Tampilan Kecamatan • Perbesar untuk melihat detail desa & RW/RT";
        } else {
            // Jika zoom >= 14: tampilkan detail normal
            if (kecamatanMarker && map.hasLayer(kecamatanMarker)) {
                map.removeLayer(kecamatanMarker);
            }
            document.querySelectorAll(".leaflet-tooltip").forEach(function (el) {
                el.style.display = "";
            });
            if (zoomHint) zoomHint.textContent = "Tampilan Detail • Klik poligon atau ikon untuk melihat informasi";
        }
    }

    setTimeout(function () {
        const lyrKec = findLayerByKeyword("KEL_DESA_PL");
        if (lyrKec && typeof map !== "undefined") {
            map.fitBounds(lyrKec.getBounds(), { padding: [30, 30] });
        }
        updateZoomViewMode();
    }, 500);

    if (typeof map !== "undefined") {
        map.on("zoomend", updateZoomViewMode);
    }

    // ===== 2. TOMBOL NAVIGASI KE PETA KECAMATAN & DESA =====
    function scrollToMap() {
        const section = document.getElementById("peta-section");
        if (section) section.scrollIntoView({ behavior: "smooth" });
        setTimeout(adjustMapSize, 400);
    }

    function goToKecamatan() {
        scrollToMap();
        const lyrKec = findLayerByKeyword("KEL_DESA_PL");
        if (lyrKec && typeof map !== "undefined") {
            setTimeout(function () {
                map.fitBounds(lyrKec.getBounds(), { padding: [25, 25], maxZoom: 12 });
            }, 350);
        }
    }

    function goToDesa() {
        scrollToMap();
        const lyrDesa = findLayerByKeyword("Karangnangka");
        if (lyrDesa && typeof map !== "undefined") {
            setTimeout(function () {
                map.fitBounds(lyrDesa.getBounds(), { padding: [25, 25], maxZoom: 16 });
            }, 350);
        }
    }

    ["btnPetaKecamatan", "heroBtnKecamatan"].forEach(function (id) {
        const el = document.getElementById(id);
        if (el) el.addEventListener("click", goToKecamatan);
    });

    ["btnPetaDesa", "heroBtnDesa"].forEach(function (id) {
        const el = document.getElementById(id);
        if (el) el.addEventListener("click", goToDesa);
    });

    // ===== 3. SEARCH BAR AUTO-SCAN LAYER =====
    const searchInput = document.getElementById("searchInput");
    const searchResults = document.getElementById("searchResults");
    const clearSearch = document.getElementById("clearSearch");

    if (!searchInput || typeof map === "undefined") return;

    let searchIndex = [];
    const seenKeys = new Set();

    function buildSearchIndex() {
        searchIndex = [];
        seenKeys.clear();
        for (const key in window) {
            if (!key.startsWith("layer_")) continue;
            const layerGroup = window[key];
            if (!layerGroup || typeof layerGroup.eachLayer !== "function") continue;

            const category = key.replace(/^layer_/, "").replace(/_\d+$/, "").replace(/([a-z])([A-Z])/g, "$1 $2").replace(/_/g, " ").trim();

            layerGroup.eachLayer(function (subLayer) {
                const props = (subLayer.feature && subLayer.feature.properties) || {};
                const title = props["Nama"] || props["kel_desa"] || props["nama"] || props["Nama_Jalan"] || props["NamaSungai"] || props["name"] || props["names.primary"] || props["ori_name"];
                if (!title || String(title).trim() === "") return;

                const cleanTitle = String(title).trim();
                const uniqueId = cleanTitle.toLowerCase() + "|" + category.toLowerCase();
                if (seenKeys.has(uniqueId)) return;
                seenKeys.add(uniqueId);

                searchIndex.push({
                    title: cleanTitle,
                    category: props["Jenis"] ? category + " • " + props["Jenis"] : category,
                    alamat: props["Alamat"] || "",
                    targetLayer: subLayer,
                    parentLayer: layerGroup
                });
            });
        }
    }

    setTimeout(buildSearchIndex, 700);

    searchInput.addEventListener("input", function () {
        if (searchIndex.length === 0) buildSearchIndex();
        const keyword = this.value.toLowerCase().trim();
        searchResults.innerHTML = "";
        clearSearch.style.display = keyword ? "block" : "none";

        if (!keyword) {
            searchResults.classList.remove("active");
            return;
        }

        const matches = searchIndex.filter(function (item) {
            return item.title.toLowerCase().includes(keyword) || item.category.toLowerCase().includes(keyword) || item.alamat.toLowerCase().includes(keyword);
        }).slice(0, 12);

        if (matches.length === 0) {
            searchResults.innerHTML = '<li><small>Lokasi "' + this.value + '" tidak ditemukan</small></li>';
        } else {
            matches.forEach(function (match) {
                const li = document.createElement("li");
                li.innerHTML = "<strong>" + match.title + "</strong><small>" + match.category + (match.alamat ? " — " + match.alamat : "") + "</small>";
                li.addEventListener("click", function () {
                    if (match.parentLayer && !map.hasLayer(match.parentLayer)) map.addLayer(match.parentLayer);
                    if (typeof match.targetLayer.getBounds === "function") {
                        map.fitBounds(match.targetLayer.getBounds(), { maxZoom: 17, padding: [30, 30] });
                    } else if (typeof match.targetLayer.getLatLng === "function") {
                        map.setView(match.targetLayer.getLatLng(), 18);
                    }
                    if (typeof match.targetLayer.openPopup === "function") {
                        setTimeout(function () { match.targetLayer.openPopup(); }, 300);
                    }
                    searchInput.value = match.title;
                    searchResults.classList.remove("active");
                });
                searchResults.appendChild(li);
            });
        }
        searchResults.classList.add("active");
    });

    clearSearch.addEventListener("click", function () {
        searchInput.value = "";
        searchResults.classList.remove("active");
        this.style.display = "none";
        searchInput.focus();
    });

    document.addEventListener("click", function (e) {
        if (!e.target.closest(".custom-search-wrapper")) {
            searchResults.classList.remove("active");
        }
    });
});
