document.addEventListener("DOMContentLoaded", function () {
    // 1. Penyesuaian Ukuran Layar Otomatis (HP & Laptop)
    function adjustMapSize() {
        if (typeof map !== "undefined") {
            map.invalidateSize();
        }
    }
    setTimeout(adjustMapSize, 300);
    window.addEventListener("resize", adjustMapSize);
    window.addEventListener("orientationchange", function () {
        setTimeout(adjustMapSize, 250);
    });

    // Helper: Cari layer di window berdasarkan kata kunci nama layer (bebas nomor urut)
    function findLayerByKeyword(keyword) {
        for (const key in window) {
            if (key.startsWith("layer_") && key.toLowerCase().includes(keyword.toLowerCase())) {
                const lyr = window[key];
                if (lyr && typeof lyr.getBounds === "function") {
                    return lyr;
                }
            }
        }
        return null;
    }

    // 2. Navigasi Menu Header: Peta Kecamatan & Peta Desa
    const btnPetaKecamatan = document.getElementById("btnPetaKecamatan");
    const btnPetaDesa = document.getElementById("btnPetaDesa");

    function setActiveMenu(activeBtn) {
        [btnPetaKecamatan, btnPetaDesa].forEach(function (btn) {
            if (btn) btn.classList.remove("active");
        });
        if (activeBtn) activeBtn.classList.add("active");
    }

    if (btnPetaKecamatan && typeof map !== "undefined") {
        btnPetaKecamatan.addEventListener("click", function () {
            setActiveMenu(btnPetaKecamatan);
            const lyrKec = findLayerByKeyword("KEL_DESA_PL");
            if (lyrKec) {
                if (!map.hasLayer(lyrKec)) map.addLayer(lyrKec);
                map.fitBounds(lyrKec.getBounds(), { padding: [20, 20] });
            }
        });
    }

    if (btnPetaDesa && typeof map !== "undefined") {
        btnPetaDesa.addEventListener("click", function () {
            setActiveMenu(btnPetaDesa);
            const lyrDesa = findLayerByKeyword("Karangnangka");
            if (lyrDesa) {
                if (!map.hasLayer(lyrDesa)) map.addLayer(lyrDesa);
                map.fitBounds(lyrDesa.getBounds(), { padding: [20, 20] });
            }
        });
    }

    // 3. Search Bar Pintar (Otomatis memindai semua layer & mengabaikan nomor urut)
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

            // Buat nama kategori rapi dari nama layer
            const category = key
                .replace(/^layer_/, "")
                .replace(/_\d+$/, "")
                .replace(/([a-z])([A-Z])/g, "$1 $2")
                .replace(/_/g, " ")
                .trim();

            layerGroup.eachLayer(function (subLayer) {
                const props = (subLayer.feature && subLayer.feature.properties) || {};
                const title =
                    props["Nama"] ||
                    props["kel_desa"] ||
                    props["nama"] ||
                    props["Nama_Jalan"] ||
                    props["NamaSungai"] ||
                    props["name"] ||
                    props["names.primary"] ||
                    props["ori_name"];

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

    // Bangun indeks pencarian setelah seluruh layer selesai dimuat
    setTimeout(buildSearchIndex, 600);

    searchInput.addEventListener("input", function () {
        if (searchIndex.length === 0) buildSearchIndex();

        const keyword = this.value.toLowerCase().trim();
        searchResults.innerHTML = "";
        clearSearch.style.display = keyword ? "block" : "none";

        if (!keyword) {
            searchResults.classList.remove("active");
            return;
        }

        const matches = searchIndex
            .filter(function (item) {
                return (
                    item.title.toLowerCase().includes(keyword) ||
                    item.category.toLowerCase().includes(keyword) ||
                    item.alamat.toLowerCase().includes(keyword)
                );
            })
            .slice(0, 12);

        if (matches.length === 0) {
            searchResults.innerHTML = '<li><small>Lokasi "' + this.value + '" tidak ditemukan</small></li>';
        } else {
            matches.forEach(function (match) {
                const li = document.createElement("li");
                li.innerHTML =
                    "<strong>" + match.title + "</strong>" +
                    "<small>" + match.category + (match.alamat ? " — " + match.alamat : "") + "</small>";

                li.addEventListener("click", function () {
                    // Tampilkan layer induk jika sedang tersembunyi karena zoom
                    if (match.parentLayer && !map.hasLayer(match.parentLayer)) {
                        map.addLayer(match.parentLayer);
                    }
                    if (typeof match.targetLayer.getBounds === "function") {
                        map.fitBounds(match.targetLayer.getBounds(), { maxZoom: 17, padding: [30, 30] });
                    } else if (typeof match.targetLayer.getLatLng === "function") {
                        map.setView(match.targetLayer.getLatLng(), 18);
                    }
                    if (typeof match.targetLayer.openPopup === "function") {
                        setTimeout(function () {
                            match.targetLayer.openPopup();
                        }, 300);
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
