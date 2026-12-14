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

    // 2. Pencarian Lokasi dari Seluruh Layer Bawaan
    const searchInput = document.getElementById("searchInput");
    const searchResults = document.getElementById("searchResults");
    const clearSearch = document.getElementById("clearSearch");

    if (!searchInput || typeof map === "undefined") return;

    const layerConfigs = [
        { layer: window.layer_Karangnangka_15, prop: "kel_desa", label: "Desa" },
        { layer: window.layer_KecamatanKedungbantengKEL_DESA_PL_2, prop: "kel_desa", label: "Desa Sekitar" },
        { layer: window.layer_PolygonRW_16, prop: "Nama", label: "Wilayah RW" },
        { layer: window.layer_PolygonRT_17, prop: "Nama", label: "Wilayah RT" },
        { layer: window.layer_PointKesehatan_20, prop: "Nama", label: "Kesehatan" },
        { layer: window.layer_PointPendidikan_23, prop: "Nama", label: "Pendidikan" },
        { layer: window.layer_PointIbadah_25, prop: "Nama", label: "Tempat Ibadah" },
        { layer: window.layer_LayananMasyarakat_21, prop: "Nama", label: "Layanan Masyarakat" },
        { layer: window.layer_PerdagangandanJasa_22, prop: "Nama", label: "Perdagangan & Jasa" },
        { layer: window.layer_PointHiburan_26, prop: "Nama", label: "Hiburan & Olahraga" },
        { layer: window.layer_Jalan_Kabupatenjalan_kabupaten_19, prop: "Nama_Jalan", label: "Jalan Kabupaten" },
        { layer: window.layer_Jalan_Desa_29, prop: "Nama_Jalan", label: "Jalan Desa" },
        { layer: window.layer_Jalan_RW_27, prop: "Nama_Jalan", label: "Jalan RW" },
        { layer: window.layer_Sungai_28, prop: "NamaSungai", label: "Sungai" }
    ];

    let searchIndex = [];

    layerConfigs.forEach(function (cfg) {
        if (cfg.layer && typeof cfg.layer.eachLayer === "function") {
            cfg.layer.eachLayer(function (subLayer) {
                const props = (subLayer.feature && subLayer.feature.properties) || {};
                const title = props[cfg.prop] || props["Nama"] || props["kel_desa"] || props["Nama_Jalan"] || props["NamaSungai"];
                if (title && String(title).trim() !== "") {
                    searchIndex.push({
                        title: String(title).trim(),
                        category: props["Jenis"] ? cfg.label + " • " + props["Jenis"] : cfg.label,
                        alamat: props["Alamat"] || "",
                        targetLayer: subLayer
                    });
                }
            });
        }
    });

    searchInput.addEventListener("input", function () {
        const keyword = this.value.toLowerCase().trim();
        searchResults.innerHTML = "";
        clearSearch.style.display = keyword ? "block" : "none";

        if (!keyword) {
            searchResults.classList.remove("active");
            return;
        }

        const matches = searchIndex.filter(function (item) {
            return (
                item.title.toLowerCase().includes(keyword) ||
                item.category.toLowerCase().includes(keyword) ||
                item.alamat.toLowerCase().includes(keyword)
            );
        }).slice(0, 12);

        if (matches.length === 0) {
            searchResults.innerHTML = '<li><small>Lokasi "' + this.value + '" tidak ditemukan</small></li>';
        } else {
            matches.forEach(function (match) {
                const li = document.createElement("li");
                li.innerHTML =
                    "<strong>" + match.title + "</strong>" +
                    "<small>" + match.category + (match.alamat ? " — " + match.alamat : "") + "</small>";

                li.addEventListener("click", function () {
                    if (typeof match.targetLayer.getBounds === "function") {
                        map.fitBounds(match.targetLayer.getBounds(), { maxZoom: 17 });
                    } else if (typeof match.targetLayer.getLatLng === "function") {
                        map.setView(match.targetLayer.getLatLng(), 18);
                    }
                    if (typeof match.targetLayer.openPopup === "function") {
                        match.targetLayer.openPopup();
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
