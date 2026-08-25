import { useState } from "react";

export default function MangaAutoFetcher({ mangaName, onCoverFetched }) {
    const [loading, setLoading] = useState(false);
    const [lastQuery, setLastQuery] = useState("");
    const [currentIndex, setCurrentIndex] = useState(0);

    const fetchCover = async () => {
        if (!mangaName || !mangaName.trim()) {
            alert("Primero escribe el nombre de la serie");
            return;
        }

        setLoading(true);

        // Si cambia el nombre del manga, reiniciamos el índice de búsqueda a 0
        let nextIndex = currentIndex;
        if (mangaName.trim() !== lastQuery) {
            nextIndex = 0;
            setLastQuery(mangaName.trim());
            setCurrentIndex(0);
        }

        try {
            // Usamos 'Page' para poder pedir múltiples resultados (ej. perPage: 5)
            const query = `
                query ($search: String, $page: Int) {
                    Page (page: $page, perPage: 5) {
                        media (search: $search, type: MANGA) {
                            title {
                                romaji
                                english
                                native
                            }
                            coverImage {
                                large
                            }
                            volumes
                        }
                    }
                }
            `;

            const response = await fetch('https://graphql.anilist.co', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json',
                },
                body: JSON.stringify({
                    query: query,
                    variables: { search: mangaName, page: 1 }
                })
            });

            const data = await response.json();
            const mediaList = data?.data?.Page?.media;

            if (mediaList && mediaList.length > 0) {
                // Si el índice actual se pasa del total de resultados encontrados, volvemos al 0
                const targetIndex = nextIndex % mediaList.length;
                const selectedMedia = mediaList[targetIndex];

                onCoverFetched({
                    imageUrl: selectedMedia.coverImage?.large || "",
                    volumes: selectedMedia.volumes || ""
                });

                // Incrementamos el índice para que el próximo clic busque el siguiente resultado parecido
                setCurrentIndex(targetIndex + 1);
            } else {
                alert("No se encontró ninguna coincidencia para esta serie.");
            }
        } catch (error) {
            console.error("Error al buscar la portada:", error);
            alert("Hubo un error al conectar con AniList.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <button 
            type="button" 
            className="inputs" 
            onClick={fetchCover}
            style={{ cursor: "pointer", background: "#333", color: "#fff" }}
        >
            {loading ? "Buscando portada..." : "🔍 Buscar Portada (Clic para alternar)"}
        </button>
    );
}