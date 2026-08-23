import { useState } from 'react'
import MangaButton from "./mangabutton"

function App() {
  const mangaButtonDeploy = true;

  return (
    <>
      <div>
        {mangaButtonDeploy && <MangaButton />}
      </div>
    </>
  )
}

export default App