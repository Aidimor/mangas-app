import { useState, useEffect, useRef } from "react";
import { supabase } from "./supabaseClient";
import MangaAutoFetcher from "./mangaAutoFetcher";
import "./mangabutton.css";

export default function MangaButon() {
    const [mangaList, setMangaList] = useState([]);

    // Modos de vista: null (carrusel), "CREATE" (nuevo), o ID del manga
    const [activeMode, setActiveMode] = useState(null); 

    // Estado que almacena el objeto del manga que se está visualizando en el panel de detalles
    const [viewingManga, setViewingManga] = useState(null);

    // Estado para saber qué tomo se está editando actualmente con un input
    const [selectedTomo, setSelectedTomo] = useState(null);
    const [tempPrice, setTempPrice] = useState("");

    // Estados para los inputs del formulario de creación/edición
    const [imgCurrentURL, imgSetURL] = useState("");
    const [currentName, setName] = useState("");
    const [currentTomos, setTomos] = useState("");

    // --- ESTADOS Y REFERENCIAS PARA EL DRAG (ARRASTRE) ROBUSTO ---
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

    // Efecto para manejar el movimiento y la liberación del mouse de forma global (en toda la ventana)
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

    // Cargar los mangas desde Supabase al iniciar la aplicación
    useEffect(() => {
        fetchMangas();
    }, []);

    const fetchMangas = async () => {
        const { data, error } = await supabase.from('mangas').select('*');
        if (error) {
            console.error("Error al cargar mangas:", error);
        } else {
            setMangaList(data || []);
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
        setMangaList(mangaList.map(m => m.id === updatedManga.id ? updatedManga : m));
        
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
                setMangaList([...mangaList, data[0]]);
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

            setMangaList(mangaList.map(manga => 
                manga.id === activeMode 
                    ? { ...manga, name: currentName, image: imgCurrentURL, tomos: parsedTomos }
                    : manga
            ));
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

        setMangaList(mangaList.filter((manga) => manga.id !== activeMode));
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
    flexDirection: "column", 
    alignItems: "center", 
    justifyContent: "center",
    gap: "2px", 
    width: "100%", 
    maxWidth: "400px", 
    boxSizing: "border-box",
    margin: "0 auto" 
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
                        {mangaList.map((manga) => {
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
                                    {/* Panel superior con conteo y precio */}
                                    <div className="blackPanel" style={{ display: "flex", flexDirection: "row", justifyContent: "space-between", alignItems: "center", height: "auto", padding: "6px 12px" }}>
                                        <h1 className="seriesName" style={{ fontSize: "15px", textAlign: "left", margin: "0" }}>
                                            {bought}/{total} mangas
                                        </h1>

                                        <h1 className="seriesName" style={{ fontSize: "15px", textAlign: "right", margin: "0", color:"gold"}}>
                                            ${totalSpent}
                                        </h1>
                                    </div>

                                    {/* Imagen de la serie */}
                   <img 
    src={manga.image || "https://via.placeholder.com/300"}            
    style={{ width: "100%", height: "100%", objectFit: "cover", pointerEvents: "none" }} 
    alt="Manga"
    draggable="false"
/>

{/* Panel inferior con la clase "gold" flotando sobre la imagen */}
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
                                style={{ width: "100%", height: "200px", objectFit: "cover", flexShrink: 0, borderRadius: "4px" }} 
                                alt="Manga"
                                draggable="false"
                            />

                            {/* TÍTULO DE LA SERIE EN EL PANEL DE DETALLES */}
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

                        {/* Input para el nombre de la serie */}
                        <input 
                            className="inputs" 
                            placeholder="Nombre de la serie..."
                            type="text"    
                            value={currentName}
                            onChange={(e) => setName(e.target.value)} 
                            required
                        />

                        {/* BOTÓN DE AUTO-FETCH */}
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

            {/* BOTÓN DE AGREGAR SERIE FUERA DEL CARRUSEL (DEBAJO) */}
            {activeMode === null && viewingManga === null && (
                <button className="addButton"
                    onClick={openCreateMode}
                    style={{
                        padding: "10px 20px",
                        backgroundColor: "#111",
                        color: "#fff",
                        border: "1px solid #333",
                        borderRadius: "8px",
                        cursor: "pointer",
                        fontSize: "14px",
                        fontWeight: "bold",
                        transition: "background 0.2s"
                    }}
                >
                    + Agregar Serie
                </button>
            )}

        </div>
    );
}