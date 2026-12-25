package com.aegis.browser

import android.app.Activity
import android.app.AlertDialog
import android.graphics.Color
import android.text.InputType
import android.view.Gravity
import android.view.View
import android.widget.Button
import android.widget.EditText
import android.widget.LinearLayout
import android.widget.Toast

val BACKGROUND = Color.rgb(2, 6, 23)
val PANEL = Color.rgb(15, 23, 42)
val ACCENT = Color.rgb(34, 211, 238)

fun Activity.dp(value: Int) = (value * resources.displayMetrics.density).toInt()

fun Activity.toast(message: String) = Toast.makeText(this, message, Toast.LENGTH_LONG).show()

fun Activity.button(label: String, action: (View) -> Unit) =
    Button(this, null, android.R.attr.borderlessButtonStyle).apply {
        text = label
        isAllCaps = false
        textSize = 16f
        minWidth = 0
        minimumWidth = 0
        setPadding(dp(4), 0, dp(4), 0)
        setOnClickListener(action)
    }

fun Activity.field(label: String, value: String = "", secret: Boolean = false) = EditText(this).apply {
    hint = label
    setText(value)
    setSingleLine()
    if (secret) inputType = InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_VARIATION_PASSWORD
}

fun Activity.column(vararg views: View) = LinearLayout(this).apply {
    orientation = LinearLayout.VERTICAL
    views.forEach { addView(it) }
}

fun Activity.row(vararg views: View) = LinearLayout(this).apply {
    gravity = Gravity.CENTER_VERTICAL
    views.forEach { addView(it) }
}

fun Activity.choose(title: String, labels: List<String>, pick: (Int) -> Unit): AlertDialog.Builder {
    val builder = AlertDialog.Builder(this).setTitle(title)
    if (labels.isEmpty()) builder.setMessage("Nothing here yet.")
    else builder.setItems(labels.toTypedArray()) { _, which -> pick(which) }
    return builder.setNegativeButton("Close", null)
}
