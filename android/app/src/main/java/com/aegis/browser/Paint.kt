package com.aegis.browser

import android.annotation.SuppressLint
import android.app.Activity
import android.app.AlertDialog
import android.content.ContentValues
import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.Path
import android.os.Build
import android.provider.MediaStore
import android.view.MotionEvent
import android.view.View
import android.widget.ImageView
import android.widget.LinearLayout
import java.io.File

private class Stroke(val path: Path, val paint: Paint)

private class Pad(context: Context) : View(context) {
    val strokes = mutableListOf<Stroke>()
    var background_: Bitmap? = null
    var color = Color.BLACK
    var width_ = 6f

    override fun onDraw(canvas: Canvas) {
        canvas.drawColor(Color.WHITE)
        background_?.let { canvas.drawBitmap(it, 0f, 0f, null) }
        strokes.forEach { canvas.drawPath(it.path, it.paint) }
    }

    @SuppressLint("ClickableViewAccessibility")
    override fun onTouchEvent(event: MotionEvent): Boolean {
        when (event.actionMasked) {
            MotionEvent.ACTION_DOWN -> {
                parent.requestDisallowInterceptTouchEvent(true)
                val paint = Paint(Paint.ANTI_ALIAS_FLAG).also {
                    it.color = color
                    it.style = Paint.Style.STROKE
                    it.strokeWidth = width_ * resources.displayMetrics.density / 2
                    it.strokeCap = Paint.Cap.ROUND
                    it.strokeJoin = Paint.Join.ROUND
                }
                strokes.add(Stroke(Path().apply { moveTo(event.x, event.y); lineTo(event.x + 0.1f, event.y) }, paint))
            }
            MotionEvent.ACTION_MOVE -> strokes.lastOrNull()?.path?.let { path ->
                for (i in 0 until event.historySize) path.lineTo(event.getHistoricalX(i), event.getHistoricalY(i))
                path.lineTo(event.x, event.y)
            }
        }
        invalidate()
        return true
    }

    fun image(): Bitmap = Bitmap.createBitmap(width, height, Bitmap.Config.ARGB_8888).also { draw(Canvas(it)) }
}

/** Drawings and signatures stay in the app's private storage unless you export one. */
class Painter(private val activity: Activity) {
    private val pad = Pad(activity)
    private val folder = File(activity.filesDir, "drawings").apply { mkdirs() }

    val layout: LinearLayout = activity.column().apply {
        val colors = listOf("Black" to Color.BLACK, "Blue" to Color.rgb(29, 78, 216), "Red" to Color.RED)
        var colorIndex = 0
        val widths = listOf(3f, 6f, 12f, 24f)
        var widthIndex = 1
        val weight = { LinearLayout.LayoutParams(0, activity.dp(48), 1f) }
        addView(activity.row().apply {
            addView(activity.button("Black") {
                colorIndex = (colorIndex + 1) % colors.size
                pad.color = colors[colorIndex].second
                (it as android.widget.Button).text = colors[colorIndex].first
            }, weight())
            addView(activity.button("Pen 2") {
                widthIndex = (widthIndex + 1) % widths.size
                pad.width_ = widths[widthIndex]
                (it as android.widget.Button).text = "Pen ${widthIndex + 1}"
            }, weight())
            addView(activity.button("Undo") { pad.strokes.removeLastOrNull(); pad.invalidate() }, weight())
            addView(activity.button("Clear") { pad.strokes.clear(); pad.background_ = null; pad.invalidate() }, weight())
        })
        addView(pad, LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, 0, 1f))
        addView(activity.row().apply {
            addView(activity.button("Save") { save() }, weight())
            addView(activity.button("Saved") { saved() }, weight())
        })
    }

    private fun save() {
        if (pad.strokes.isEmpty()) return activity.toast("Draw something first")
        val name = activity.field("Name", "Signature ${folder.list()?.size?.plus(1) ?: 1}")
        AlertDialog.Builder(activity).setTitle("Save drawing").setView(name)
            .setPositiveButton("Save") { _, _ ->
                val safe = name.text.toString().replace(Regex("[^\\p{L}\\p{N} _-]"), "").ifBlank { "Drawing" }
                File(folder, "$safe.png").outputStream().use { pad.image().compress(Bitmap.CompressFormat.PNG, 100, it) }
                activity.toast("Saved $safe")
            }
            .setNegativeButton("Cancel", null).show()
    }

    private fun saved() {
        val files = folder.listFiles()?.sortedByDescending { it.lastModified() } ?: emptyList()
        activity.choose("Saved drawings", files.map { it.nameWithoutExtension }) { open(files[it]) }.show()
    }

    private fun open(file: File) {
        val preview = ImageView(activity).apply {
            setImageBitmap(BitmapFactory.decodeFile(file.path))
            adjustViewBounds = true
        }
        AlertDialog.Builder(activity).setTitle(file.nameWithoutExtension).setView(preview)
            .setPositiveButton("Draw on it") { _, _ ->
                pad.strokes.clear()
                pad.background_ = BitmapFactory.decodeFile(file.path)
                pad.invalidate()
            }
            .setNeutralButton("Export to Photos") { _, _ -> export(file) }
            .setNegativeButton("Delete") { _, _ -> file.delete() }
            .show()
    }

    private fun export(file: File) {
        if (Build.VERSION.SDK_INT < 29) return activity.toast("Export needs Android 10 or newer")
        val values = ContentValues().apply {
            put(MediaStore.Images.Media.DISPLAY_NAME, file.name)
            put(MediaStore.Images.Media.MIME_TYPE, "image/png")
        }
        val result = runCatching {
            val target = activity.contentResolver.insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, values)!!
            activity.contentResolver.openOutputStream(target)!!.use { out -> file.inputStream().use { it.copyTo(out) } }
        }
        activity.toast(if (result.isSuccess) "Exported to Photos" else "Export failed")
    }
}
