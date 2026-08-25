import { useState, useEffect, useRef } from "react";
import { supabase } from "./supabaseClient";
import MangaAutoFetcher from "./mangaAutoFetcher";
import "./mangabutton.css";

export default function MangaButon() {
    const [mangaList, setMangaList] = useState([]);
    const [displayedMangaList, setDisplayedMangaList] = useState([]);
    const [activeMode, setActiveMode] = useState(null); 
    const [viewingManga, setViewingManga] = useState(null);
    const [selectedTomo, setSelectedTomo] = useState(null);
    const [tempPrice, setTempPrice] = useState("");
    const [imgCurrentURL, imgSetURL] = useState("");
    const [currentName, setName] = useState("");
    const [currentTomos, setTomos] = useState("");
    const [sortMode, setSortMode] = useState("alpha-asc"); // "alpha-asc" | "alpha-desc" | "tomos-desc" | "dinero-desc"

    // --- ESTADOS Y REFERENCIAS PARA EL DRAG (ARRASTRE) ---
    const carouselRef = useRef(null);
    const [isDragging, setIsDragging] = useState(false);
    const [startX, setStartX] = useState(0);
    const [scrollLeft, setScrollLeft] = useState(0);
    const [hasMoved, setHasMoved] = useState(false);

    const handleMouseDown = (e) => {
        setIsDragging(true);
        setHasMoved(false);
        setStartX(e.clientX);
        setScrollLeft(carouselRef.current.scrollLeft);
    };

    useEffect(() => {
        const handleGlobalMouseMove = (e) => {
            if (!isDragging || !carouselRef.current) return;
            e.preventDefault();
            
            const x = e.clientX;
            const walk = (x - startX); 
            
            if (Math.abs(walk) > 5) {
                setHasMoved(true);
            }

            const container = carouselRef.current;
            const newScrollLeft = scrollLeft - walk;
            const maxScrollLeft = container.scrollWidth - container.clientWidth;

            container.scrollLeft = Math.max(0, Math.min(newScrollLeft, maxScrollLeft));
        };

        const handleGlobalMouseUp = () => {
            setIsDragging(false);
        };

        if (isDragging) {
            window.addEventListener("mousemove", handleGlobalMouseMove);
            window.addEventListener("mouseup", handleGlobalMouseUp);
        }

        return () => {
            window.removeEventListener("mousemove", handleGlobalMouseMove);
            window.removeEventListener("mouseup", handleGlobalMouseUp);
        };
    }, [isDragging, startX, scrollLeft]);
    // -------------------------------------------------------------

    useEffect(() => {
        fetchMangas();
    }, []);

    const fetchMangas = async () => {
        const { data, error } = await supabase.from('mangas').select('*');
        if (error) {
            console.error("Error al cargar mangas:", error);
        } else {
            const list = data || [];
            setMangaList(list);
            setDisplayedMangaList(list);
        }
    };

    const getBoughtCount = (prices, totalTomos) => {
        if (!prices) return 0;
        let count = 0;
        for (let i = 1; i <= totalTomos; i++) {
            if (prices[i] && prices[i].trim() !== "") {
                count++;
            }
        }
        return count;
    };

    const getTotalSpent = (prices, totalTomos) => {
        if (!prices) return 0;
        let sum = 0;
        for (let i = 1; i <= totalTomos; i++) {
            const priceStr = prices[i];
            if (priceStr && priceStr.trim() !== "") {
                const num = parseFloat(priceStr);
                if (!isNaN(num)) {
                    sum += num;
                }
            }
        }
        return sum;
    };

    // Función cíclica para ordenar por Alfabético, Tomos y Dinero
    const cycleSortOrder = () => {
        let nextMode = "alpha-asc";
        if (sortMode === "alpha-asc") nextMode = "alpha-desc";
        else if (sortMode === "alpha-desc") nextMode = "tomos-desc";
        else if (sortMode === "tomos-desc") nextMode = "dinero-desc";
        else if (sortMode === "dinero-desc") nextMode = "alpha-asc";

        setSortMode(nextMode);

        const sorted = [...displayedMangaList].sort((a, b) => {
            if (nextMode === "alpha-asc" || nextMode === "alpha-desc") {
                const nameA = (a.name || "").toLowerCase();
                const nameB = (b.name || "").toLowerCase();
                return nextMode === "alpha-asc" 
                    ? nameA.localeCompare(nameB) 
                    : nameB.localeCompare(nameA);
            } 
            else if (nextMode === "tomos-desc") {
                const countA = getBoughtCount(a.prices, a.tomos || 0);
                const countB = getBoughtCount(b.prices, b.tomos || 0);
                return countB - countA; // Mayor a menor
            } 
            else if (nextMode === "dinero-desc") {
                const spentA = getTotalSpent(a.prices, a.tomos || 0);
                const spentB = getTotalSpent(b.prices, b.tomos || 0);
                return spentB - spentA; // Mayor a menor
            }
            return 0;
        });

        setDisplayedMangaList(sorted);
    };

    const getSortButtonLabel = () => {
        switch (sortMode) {
            case "alpha-asc": return "Ordenar: A-Z";
            case "alpha-desc": return "Ordenar: Z-A";
            case "tomos-desc": return "Ordenar: Más Tomos";
            case "dinero-desc": return "Ordenar: Más Gastos";
            default: return "Ordenar";
        }
    };

    const openCreateMode = () => {
        setName("");
        imgSetURL("");
        setTomos("");
        setViewingManga(null);
        setActiveMode("CREATE");
    };

    const openEditMode = (manga) => {
        setName(manga.name);
        imgSetURL(manga.image);
        setTomos(manga.tomos);
        setViewingManga(null);
        setSelectedTomo(null);
        setActiveMode(manga.id);
    };

    const handleCardClick = (manga) => {
        if (hasMoved) return;
        setViewingManga(manga);
        setSelectedTomo(null);
    };

    const handleSelectTomo = (tomoNum) => {
        setSelectedTomo(tomoNum);
        const currentPrice = (viewingManga.prices && viewingManga.prices[tomoNum]) || "";
        setTempPrice(currentPrice);
    };

    const handleSavePrice = async (e) => {
        e.preventDefault();
        if (selectedTomo === null) return;

        const updatedPrices = {
            ...(viewingManga.prices || {}),
            [selectedTomo]: tempPrice.trim()
        };

        const updatedManga = {
            ...viewingManga,
            prices: updatedPrices
        };

        const { error } = await supabase
            .from('mangas')
            .update({ prices: updatedPrices })
            .eq('id', viewingManga.id);

        if (error) {
            console.error("Error al actualizar precio:", error);
            alert("Error al actualizar precio: " + error.message);
            return;
        }

        setViewingManga(updatedManga);
        const newList = mangaList.map(m => m.id === updatedManga.id ? updatedManga : m);
        setMangaList(newList);
        setDisplayedMangaList(newList);
        
        setSelectedTomo(null);
        setTempPrice("");
    };

    const handleSave = async (e) => {
        e.preventDefault();
        if (!currentName.trim()) return;

        const parsedTomos = parseInt(currentTomos) || 0;

        if (activeMode === "CREATE") {
            const newSerie = {
                name: currentName,
                image: imgCurrentURL,
                tomos: parsedTomos,
                prices: {} 
            };

            const { data, error } = await supabase
                .from('mangas')
                .insert([newSerie])
                .select();

            if (error) {
                console.error("Error al crear serie:", error);
                alert("Error de Supabase al crear: " + error.message);
                return; 
            } else if (data) {
                const newList = [...mangaList, data[0]];
                setMangaList(newList);
                setDisplayedMangaList(newList);
            }
        } else {
            const { error } = await supabase
                .from('mangas')
                .update({ 
                    name: currentName, 
                    image: imgCurrentURL, 
                    tomos: parsedTomos 
                })
                .eq('id', activeMode);

            if (error) {
                console.error("Error al actualizar serie:", error);
                alert("Error de Supabase al actualizar: " + error.message);
                return; 
            }

            const newList = mangaList.map(manga => 
                manga.id === activeMode 
                    ? { ...manga, name: currentName, image: imgCurrentURL, tomos: parsedTomos }
                    : manga
            );
            setMangaList(newList);
            setDisplayedMangaList(newList);
        }

        CleanPanelFunction();
    };

    const handleDelete = async () => {
        const { error } = await supabase
            .from('mangas')
            .delete()
            .eq('id', activeMode);

        if (error) {
            console.error("Error al eliminar serie:", error);
            alert("Error al eliminar: " + error.message);
            return;
        }

        const newList = mangaList.filter((manga) => manga.id !== activeMode);
        setMangaList(newList);
        setDisplayedMangaList(newList);
        CleanPanelFunction();
    };

    const CleanPanelFunction = () => {
        setName("");
        imgSetURL("");
        setTomos("");
        setActiveMode(null);
        setViewingManga(null);
        setSelectedTomo(null);
    };

    return (
        <div style={{ display: "flex", flexDirection: "column", width: "100%", gap: "15px", alignItems: "center" }}>
            
            {/* 1. TÍTULO SUPERIOR */}
            <div className="mainInfo" style={{ 
                display: "flex",    
                width: "100%",    
                boxSizing: "border-box"    
            }}>
                <h2 className="inputs" style={{ margin: -2, width: "100%" }}>
                    Total Series: {mangaList.length}
                </h2>
                <h2 className="inputs" style={{ margin: -2, width: "100%" }}>
                    Total Mangas: {mangaList.reduce((acc, manga) => acc + (getBoughtCount(manga.prices, manga.tomos || 0)), 0)}
                </h2>
                <h2 className="inputs" style={{ margin: -2, width: "100%" }}>
                    Total Gastos: <span style={{ color: "gold" }}>${mangaList.reduce((acc, manga) => acc + (getTotalSpent(manga.prices, manga.tomos || 0)), 0)}</span>
                </h2>
            </div>

            {/* CONTENEDOR PRINCIPAL DEL CARRUSEL */}
            <div 
                ref={carouselRef}
                className="mainCarrusel" 
                onMouseDown={handleMouseDown}
                style={{ 
                    display: "flex",
                    flexDirection: "row", 
                    gap: "20px", 
                    overflowX: "auto", 
                    width: "100%",
                    padding: "10px 20px", 
                    cursor: isDragging ? "grabbing" : "grab",
                    userSelect: "none",
                    scrollbarWidth: "none"
                }}
            >
                 
                {/* CONDICIONAL 1: Vista Principal del Carrusel */}
                {activeMode === null && viewingManga === null && (
                    <>
                        {displayedMangaList.map((manga) => {
                            const total = manga.tomos || 0;
                            const bought = getBoughtCount(manga.prices, total);
                            const totalSpent = getTotalSpent(manga.prices, total);

                            return (
                                <div 
                                    key={manga.id} 
                                    className="mainButton" 
                                    onClick={() => handleCardClick(manga)} 
                                    style={{ cursor: "pointer", flexShrink: 0 }}
                                >
                                    <div className="blackPanel" style={{ display: "flex", flexDirection: "row", justifyContent: "space-between", alignItems: "center", height: "auto", padding: "6px 12px" }}>
                                        <h1 className="seriesName" style={{ fontSize: "15px", textAlign: "left", margin: "0" }}>
                                            {bought}/{total} mangas
                                        </h1>
                                        <h1 className="seriesName" style={{ fontSize: "15px", textAlign: "right", margin: "0", color:"gold"}}>
                                            ${totalSpent}
                                        </h1>
                                    </div>

                                    <img 
                                        src={manga.image || "https://via.placeholder.com/300"}            
                                        style={{ width: "100%", height: "100%", objectFit: "cover", pointerEvents: "none" }} 
                                        alt="Manga"
                                        draggable="false"
                                    />

                                    <div className="gold">
                                        <h1 className="seriesName" style={{ textAlign: "center", margin: "0", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", width: "100%" }}>
                                            {manga.name}
                                        </h1>
                                    </div>
                                </div> 
                            );
                        })}
                    </>
                )}

                {/* CONDICIONAL 2: PANEL DE DETALLES */}
                {viewingManga !== null && (() => {
                    const total = viewingManga.tomos || 0;

                    return (
                        <div className="centerCardWrapper" style={{ display: "flex", flexDirection: "column", height: "auto", justifyContent: "flex-start", gap: "10px", padding: "10px", background: "#1a1a1a", color: "#fff", flexShrink: 0 }}>
                            
                            <img 
                                src={viewingManga.image || "https://via.placeholder.com/300"}            
                                style={{ width: "100%", height: "300px", objectFit: "cover", flexShrink: 0, borderRadius: "4px" }} 
                                alt="Manga"
                                draggable="false"
                            />

                            <div style={{ textAlign: "center", width: "100%" }}>
                                <h2 style={{ fontSize: "14px", margin: "0 0 6px 0", color: "#ffeb3b", wordBreak: "break-word" }}>
                                    {viewingManga.name}
                                </h2>
                                <div style={{ 
                                    display: "flex", 
                                    flexWrap: "wrap", 
                                    gap: "6px", 
                                    maxHeight: "150px", 
                                    overflowY: "auto", 
                                    justifyContent: "center",
                                    padding: "6px",
                                    background: "rgba(0,0,0,0.3)",
                                    borderRadius: "5px"
                                }}>
                                    {Array.from({ length: total }, (_, index) => {
                                        const tomoNum = index + 1;
                                        const tomoPrice = viewingManga.prices && viewingManga.prices[tomoNum] ? viewingManga.prices[tomoNum].trim() : "";
                                        const hasPrice = tomoPrice !== "";

                                        return (
                                            <div key={tomoNum} style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
                                                <button 
                                                    onClick={() => handleSelectTomo(tomoNum)}
                                                    style={{
                                                        width: "28px",
                                                        height: "28px",
                                                        background: hasPrice ? "#2e7d32" : "#000",
                                                        color: "#fff",
                                                        border: selectedTomo === tomoNum ? "2px solid #ffeb3b" : "1px solid #555",
                                                        borderRadius: "4px",
                                                        cursor: "pointer",
                                                        fontSize: "11px",
                                                        display: "flex",
                                                        alignItems: "center",
                                                        justifyContent: "center"
                                                    }}
                                                >
                                                    {tomoNum}
                                                </button>
                                                <span style={{ fontSize: "9px", color: hasPrice ? "#81c784" : "#888", marginTop: "2px", maxWidth: "35px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                                                    {hasPrice ? `$${tomoPrice}` : "-"}
                                                </span>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>

                            <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                                {selectedTomo !== null ? (
                                    <form onSubmit={handleSavePrice} style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                                        <span style={{ fontSize: "11px", textAlign: "center" }}>Precio Tomo #{selectedTomo}:</span>
                                        <input 
                                            className="inputs" 
                                            type="text"
                                            placeholder="Ej. 150"
                                            value={tempPrice}
                                            onChange={(e) => setTempPrice(e.target.value)}
                                            autoFocus
                                            style={{ height: "24px", fontSize: "12px" }}
                                        />
                                        <div style={{ display: "flex", gap: "4px" }}>
                                            <button type="submit" className="inputs" style={{ height: "20px", fontSize: "10px", cursor: "pointer", background: "#2e7d32", color: "#fff" }}>
                                                Guardar
                                            </button>
                                            <button type="button" className="inputs" onClick={() => setSelectedTomo(null)} style={{ height: "20px", fontSize: "10px", cursor: "pointer", background: "#555", color: "#fff" }}>
                                                Cancelar
                                            </button>
                                        </div>
                                    </form>
                                ) : (
                                    <>
                                        <button 
                                            className="inputs" 
                                            onClick={() => openEditMode(viewingManga)}
                                            style={{ cursor: "pointer", background: "#333", color: "#fff", fontSize: "11px", margin: 0 }}
                                        >
                                            Modificar Serie
                                        </button>

                                        <button 
                                            className="inputs" 
                                            onClick={CleanPanelFunction}
                                            style={{ cursor: "pointer", background: "#222", color: "#fff",  fontSize: "11px", margin: 0 }}
                                        >
                                            Regresar
                                        </button>
                                    </>
                                )}
                            </div>
                        </div>
                    );
                })()}

                {/* CONDICIONAL 3: Panel de Creación / Modificación */}
                {activeMode !== null && (
                    <form onSubmit={handleSave} className="centerCardWrapper" style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "10px", background: "#222", flexShrink: 0 }}>
                        
                        {activeMode !== "CREATE" && (
                            <button 
                                type="button" 
                                className="inputs" 
                                onClick={handleDelete}
                                style={{ cursor: "pointer", background: "darkred", color: "white" }}
                            >
                                Elimina Serie
                            </button>
                        )}

                        <img 
                            src={imgCurrentURL || "https://via.placeholder.com/300"}            
                            style={{ width: "100%", height: "280px", objectFit: "cover" }} 
                            alt="Vista previa"
                            draggable="false"
                        />

                        <input 
                            className="inputs" 
                            placeholder="Nombre de la serie..."
                            type="text"    
                            value={currentName}
                            onChange={(e) => setName(e.target.value)} 
                            required
                        />

                        {/* Buscador automático de portadas */}
                        <MangaAutoFetcher 
                            mangaName={currentName} 
                            onCoverFetched={({ imageUrl, volumes }) => {
                                imgSetURL(imageUrl); 
                                if (volumes && !currentTomos) {
                                    setTomos(volumes); 
                                }
                            }}
                        />
                       
                        <input 
                            className="inputs" 
                            placeholder="Link de Imagen..." 
                            type="text"
                            value={imgCurrentURL}
                            onChange={(e) => imgSetURL(e.target.value)} 
                        />
                
                        <input 
                            className="inputs" 
                            placeholder="Total Tomos" 
                            type="number"
                            value={currentTomos}
                            onChange={(e) => setTomos(e.target.value)} 
                        />    

                        <button type="submit" className="inputs" style={{ cursor: "pointer" }}>
                            {activeMode === "CREATE" ? "Agregar Nueva Serie" : "Guardar Cambios"}
                        </button>

                        <button type="button" className="inputs" onClick={CleanPanelFunction} style={{ cursor: "pointer" }}>
                            Regresar
                        </button>
                    </form> 
                )}   

            </div>

            {/* BOTONES DE ACCIÓN INFERIORES */}
            {activeMode === null && viewingManga === null && (
                <div className="bottomActionContainer" style={{ display: "flex", flexDirection: "column", gap: "10px", width: "100%", alignItems: "center" }}>
                    <button className="inputs" onClick={cycleSortOrder} style={{ cursor: "pointer", width: "220px" }}>
                        {getSortButtonLabel()}
                    </button>
                    <button className="addButton" onClick={openCreateMode}>
                        + Agregar Serie
                    </button>
                </div>
            )}
        </div>
    );
}