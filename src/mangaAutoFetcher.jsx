import React, { useState, useEffect } from "react";

export default function MangaAutoFetcher({ mangaName, onCoverFetched }) {
    const [isLoading, setIsLoading] = useState(false);
    
    // Estados para recordar el nombre anterior y el índice de la imagen actual
    const [lastSearchedName, setLastSearchedName] = useState("");
    const [currentIndex, setCurrentIndex] = useState(0);

    // Si el usuario cambia el nombre de la serie, reiniciamos el contador a 0
    useEffect(() => {
        if (mangaName !== lastSearchedName) {
            setCurrentIndex(0);
            setLastSearchedName(mangaName);
        }
    }, [mangaName, lastSearchedName]);

    const handleFetchCover = async () => {
        if (!mangaName || !mangaName.trim()) {
            alert("Primero escribe el nombre de la serie.");
            return;
        }

        setIsLoading(true);

        // Pedimos una lista de resultados (hasta 5) en lugar de solo 1
        const query = `
            query ($search: String) {
                Page (perPage: 5) {
                    media (search: $search, type: MANGA) {
                        title {
                            romaji
                            english
                        }
                        coverImage {
                            extraLarge
                            large
                        }
                        volumes
                    }
                }
            }
        `;

        const variables = { search: mangaName.trim() };

        try {
            const response = await fetch('https://graphql.anilist.co', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json',
                },
                body: JSON.stringify({
                    query: query,
                    variables: variables
                })
            });

            const result = await response.json();
            const mediaList = result?.data?.Page?.media;

            if (mediaList && mediaList.length > 0) {
                // Calculamos qué resultado toca mostrar según las veces que le has dado clic
                const selectedIndex = currentIndex % mediaList.length;
                const media = mediaList[selectedIndex];

                const imageUrl = media.coverImage?.extraLarge || media.coverImage?.large;
                const totalVolumes = media.volumes || null;

                if (imageUrl && onCoverFetched) {
                    onCoverFetched({
                        imageUrl: imageUrl,
                        volumes: totalVolumes
                    });
                }

                // Incrementamos el índice para el siguiente clic
                setCurrentIndex(prev => prev + 1);
            } else {
                alert(`No se encontraron más portadas para "${mangaName}".`);
            }
        } catch (error) {
            console.error("Error al conectar con AniList:", error);
            alert("Error de conexión al buscar la portada.");
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <button 
            type="button"
            onClick={handleFetchCover}
            disabled={isLoading}
            style={{
                padding: "8px 12px",
                backgroundColor: "#1b5e20",
                color: "#fff",
                border: "1px solid #4caf50",
                borderRadius: "6px",
                cursor: isLoading ? "not-allowed" : "pointer",
                fontSize: "12px",
                fontWeight: "bold",
                width: "100%",
                textAlign: "center",
                marginTop: "5px"
            }}
        >
            {isLoading ? "Buscando otra..." : "✨ Buscar otra portada (Ciclar)"}
        </button>
    );
}