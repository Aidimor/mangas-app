import { useState, useEffect } from "react";
import { supabase } from "./supabaseClient";
import "./mangabutton.css";

export default function MangaButon() {
    const [mangaList, SetMangaList] = useState([]);

    // Cargar los mangas desde Supabase al iniciar la aplicación
    useEffect(() => {
        fetchMangas();
    }, []);

    const fetchMangas = async () => {
        const { data, error } = await supabase.from('mangas').select('*');
        if (error) {
            console.error("Error al cargar mangas:", error);
        } else {
            SetMangaList(data || []);
        }
    };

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

    // Función auxiliar para calcular cuántos tomos tienen precio registrado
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

    // Función para calcular el dinero total gastado en los tomos de la serie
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

    // Abrir formulario para CREAR
    const openCreateMode = () => {
        setName("");
        imgSetURL("");
        setTomos("");
        setViewingManga(null);
        setActiveMode("CREATE");
    };

    // Abrir formulario para EDITAR/MODIFICAR un manga existente
    const openEditMode = (manga) => {
        setName(manga.name);
        imgSetURL(manga.image);
        setTomos(manga.tomos);
        setViewingManga(null);
        setSelectedTomo(null);
        setActiveMode(manga.id);
    };

    // Abre el panel de detalles cuando haces clic en una serie ya seteada
    const handleCardClick = (manga) => {
        setViewingManga(manga);
        setSelectedTomo(null);
    };

    // Seleccionar un tomo para mostrar su input de precio
    const handleSelectTomo = (tomoNum) => {
        setSelectedTomo(tomoNum);
        const currentPrice = (viewingManga.prices && viewingManga.prices[tomoNum]) || "";
        setTempPrice(currentPrice);
    };

    // Guardar el precio ingresado en el input para ese tomo en Supabase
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
        SetMangaList(mangaList.map(m => m.id === updatedManga.id ? updatedManga : m));
        
        setSelectedTomo(null);
        setTempPrice("");
    };

    // Guardar (crear nuevo o actualizar existente) en Supabase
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
                return; // Evita que se limpie el panel si hay error
            } else if (data) {
                SetMangaList([...mangaList, data[0]]);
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
                return; // Evita que se limpie el panel si hay error
            }

            SetMangaList(mangaList.map(manga => 
                manga.id === activeMode 
                    ? { ...manga, name: currentName, image: imgCurrentURL, tomos: parsedTomos }
                    : manga
            ));
        }

        CleanPanelFunction();
    };

    // Eliminar serie de Supabase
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

        SetMangaList(mangaList.filter((manga) => manga.id !== activeMode));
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

    return(
        <div className="mainCarrusel" style={{ flexDirection: "row", gap: "20px", overflowX: "auto", padding: "0 20px" }}>
             
            {/* CONDICIONAL 1: Vista Principal del Carrusel */}
            {activeMode === null && viewingManga === null && (
                <>
                    <div 
                        className="mainButton" 
                        onClick={openCreateMode} 
                        style={{ cursor: "pointer", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", background: "#111", color: "#fff" }}
                    >
                        <h2>+ Agregar Serie</h2>
                    </div>

                    {mangaList.map((manga) => {
                        const total = manga.tomos || 0;
                        const bought = getBoughtCount(manga.prices, total);
                        const totalSpent = getTotalSpent(manga.prices, total);

                        return (
                            <div 
                                key={manga.id} 
                                className="mainButton" 
                                onClick={() => handleCardClick(manga)} 
                                style={{ cursor: "pointer" }}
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
                                    style={{ width: "100%", height: "100%", objectFit: "cover" }} 
                                    alt="Manga"
                                />
                            </div> 
                        );
                    })}
                </>
            )}

            {/* CONDICIONAL 2: PANEL DE DETALLES */}
            {viewingManga !== null && (() => {
                const total = viewingManga.tomos || 0;

                return (
                    <div className="mainButton" style={{ display: "flex", flexDirection: "column", height: "auto", justifyContent: "flex-start", gap: "10px", padding: "10px", background: "#1a1a1a", color: "#fff" }}>
                        
                        {/* Imagen arriba */}
                        <img 
                            src={viewingManga.image || "https://via.placeholder.com/300"}                            
                            style={{ width: "100%", height: "90px", objectFit: "cover", flexShrink: 0, borderRadius: "4px" }} 
                            alt="Manga"
                        />

                        {/* Contenedor de Tomos */}
                        <div style={{ textAlign: "center", width: "100%" }}>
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

                        {/* SECCIÓN DEL INPUT / BOTONES INFERIORES */}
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
                                        style={{ cursor: "pointer", background: "#333", color: "#fff", height: "24px", fontSize: "11px", margin: 0 }}
                                    >
                                        Modificar Serie
                                    </button>

                                    <button 
                                        className="inputs" 
                                        onClick={CleanPanelFunction}
                                        style={{ cursor: "pointer", background: "#222", color: "#fff", height: "24px", fontSize: "11px", margin: 0 }}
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
                <form onSubmit={handleSave} className="mainButton" style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "10px", background: "#222" }}>
                    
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
                        style={{ width: "100%", height: "150px", objectFit: "cover" }} 
                        alt="Vista previa"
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
                        placeholder="Nombre de la serie..."
                        type="text"    
                        value={currentName}
                        onChange={(e) => setName(e.target.value)} 
                        required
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
    );
}