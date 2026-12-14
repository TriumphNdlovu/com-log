import { Routes, Route } from "react-router-dom";
import Desktop from "./os/Desktop";

/**
 * One desktop for every URL. The desktop reads the path itself to decide
 * which window to open, so /posts/:slug, /about, /listening and the rest
 * stay linkable.
 */
export default function App() {
  return (
    <Routes>
      <Route path="*" element={<Desktop />} />
    </Routes>
  );
}
