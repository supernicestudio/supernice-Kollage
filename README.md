# supernice. Kollage

Zwei ComfyUI Nodes, um Bilder direkt in ComfyUI zu einer Kollage zusammenzusetzen und mit MiniMax H3 Image und dem Fusion LoRA zu einem Bild zu verschmelzen. Ohne Umweg über Photoshop.

Version 1.0.1

| Node | Aufgabe |
| --- | --- |
| **supernice. Kollage** | Editor mit Ebenen, Freistellen, Radierer und Zuschnitt. Die kurze Kante wird fest eingestellt, die Größe ist immer durch 32 teilbar. |
| **supernice. H3 Fusion** | Gibt Prompt und Kollage an MiniMax H3 Image weiter. H3 liest Referenzen ab Werk mit höchstens 2048 px kurzer Kante, dieser Node hebt die Grenze auf bis zu 4096 px an. Referenz und Ergebnis sind damit gleich groß, das verhindert den Drift zum Original. |

## Installation

Im Ordner `ComfyUI/custom_nodes`:

```
git clone https://github.com/supernicestudio/supernice-Kollage
```

Danach ComfyUI neu starten. Das Repo ist privat, Git muss also mit einem Konto angemeldet sein, das Zugriff hat.

Update: im Ordner `supernice-Kollage` den Befehl `git pull` ausführen und ComfyUI neu starten.

## Voraussetzungen

Entwickelt und getestet mit ComfyUI 0.50.0 (Frontend 1.62.3) auf einer RTX 5090.

**Custom Nodes**

* [ComfyUI-Pixaroma](https://gitlab.com/pixaroma/comfyui-pixaroma): liefert die Schriften für Textebenen und mehrere Nodes im Beispiel Workflow.
* [ComfyUI-KJNodes](https://github.com/kijai/ComfyUI-KJNodes): für Gewichte im Prompt wie `(cyan sky:1.4)`. Fehlt es, nutzt H3 Fusion den normalen H3 Node von ComfyUI ohne diese Gewichtung.

**Modelle im Beispiel Workflow**

| Art | Datei |
| --- | --- |
| Diffusion Model | `FineView-MMh3image-v2-fp8-pruned-Comfy.safetensors` |
| Text Encoder | `qwen3vl_32b_heretic_minimax_h3_nvfp4.safetensors` |
| VAE | `minimax_h3_image_vae_fp16.safetensors` |
| LoRA | `h3i_fusion_v0.3.safetensors` aus [siraxe/H3_Image_experiments](https://huggingface.co/siraxe/H3_Image_experiments) |

**Freistellen:** ein BiRefNet Modell, zum Beispiel `birefnet.safetensors` von [Comfy-Org/BiRefNet](https://huggingface.co/Comfy-Org/BiRefNet/tree/main/background_removal), in `ComfyUI/models/background_removal`.

## Bedienung

Beispiel Workflow: `example_workflows/supernice_Kollage_H3_Fusion.json` in ComfyUI ziehen.

1. **Kollage öffnen** klicken und zuerst den Hintergrund laden. Das erste Bild bestimmt Format und Größe.
2. Person oder Objekt als weiteres Bild dazu laden.
3. Ebene anwählen und **Remove Background** klicken. Feinarbeit mit dem Radierer `E`, zuschneiden mit `C`.
4. Links oben die **Kurze Kante** einstellen. Eigene Werte rasten auf 32 ein, aus 3000 wird 3008.
5. Platzieren, skalieren, **Save**, Editor schließen.
6. Prompt anpassen und **Run**.

### Größe

Gemessen auf einer RTX 5090 mit 6 Steps, Hochformat:

| Größe | Dauer | Drift |
| --- | --- | --- |
| 2048 x 2752 | ca. 41 s | unter 0,5 px |
| **3072 x 4096** (Empfehlung) | ca. 73 s | unter 1 px |
| 4096 x 5472 | ca. 157 s | unter 1 px |

### Prompt

Kurz bleiben. Der Kern ist immer:

```
Blend the object into the image seamlessly
```

„the object“ darf konkret werden, zum Beispiel „the woman“. Mögliche Zusätze: `fix perspective`, `relight the woman`, `at night, (cyan sky:1.4), top lighting`.

### LoRA Stärke

Fusion v0.2 und v0.3: 0.4 bis 0.8. Nur v0.1 braucht 1.0 bis 1.4. Verändert sich das Gesicht zu stark, zuerst die Stärke senken.

## Wenn etwas nicht passt

* **Das Model verschiebt sich gegenüber der Kollage:** Das LoRA `H3_Image_Fidelity_E10` ausschalten. Es arbeitet absichtlich nicht ortsfest.
* **Meldung „noch keine Kollage gespeichert“:** Kollage öffnen, bauen und mit **Save** speichern.
* **Nach einem Update sieht der Editor alt aus:** Browser mit Strg+F5 neu laden.

Kollagen und Ebenen liegen in `ComfyUI/input/supernice_kollage`.

## Lizenz und Herkunft

Der Editor (`web/`), `fx_adjust.py`, `bg_removal.py` und Teile von `kollage.py` stammen aus ComfyUI-Pixaroma v1.4.288 und wurden angepasst. Copyright (c) 2026 pixaroma, MIT Lizenz, siehe [LICENSE-Pixaroma.txt](LICENSE-Pixaroma.txt).
