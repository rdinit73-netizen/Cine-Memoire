package com.cinememoir.app.ui.modals

import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Dialog
import com.cinememoir.app.data.ColorThemeConfig
import com.cinememoir.app.data.LocalStorage
import java.time.LocalDate

@Composable
fun ExportBackupDialog(
    jsonPreview: String,
    moviesCount: Int,
    seriesCount: Int,
    colorTheme: ColorThemeConfig,
    onShareJson: () -> Unit,
    onImportJson: (String) -> LocalStorage.ImportBackupResult,
    onOpenResetDialog: () -> Unit,
    onDismiss: () -> Unit
) {
    val context = LocalContext.current
    var statusSuccess by remember { mutableStateOf<Boolean?>(null) }
    var statusMessage by remember { mutableStateOf<String?>(null) }
    var showManualJson by remember { mutableStateOf(false) }
    var rawJsonInput by remember { mutableStateOf("") }

    fun applyImportedJson(content: String) {
        val result = onImportJson(content)
        if (result.success) {
            val parts = mutableListOf<String>()
            if (result.moviesCount > 0) parts.add("${result.moviesCount} film")
            if (result.seriesCount > 0) parts.add("${result.seriesCount} serie TV")
            statusSuccess = true
            statusMessage = "Ripristino completato: ${parts.joinToString(" e ").ifBlank { "0 elementi" }} caricati."
            rawJsonInput = ""
            showManualJson = false
        } else {
            statusSuccess = false
            statusMessage = "Errore ripristino: ${result.error ?: "formato non valido"}"
        }
    }

    val openJsonLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.OpenDocument()
    ) { uri ->
        if (uri != null) {
            try {
                val content = context.contentResolver.openInputStream(uri)?.bufferedReader(Charsets.UTF_8)?.use {
                    it.readText()
                }
                if (content != null) {
                    applyImportedJson(content)
                } else {
                    statusSuccess = false
                    statusMessage = "Impossibile leggere il file selezionato."
                }
            } catch (e: Exception) {
                statusSuccess = false
                statusMessage = "Errore lettura file: ${e.localizedMessage ?: "sconosciuto"}"
            }
        }
    }

    val saveJsonLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.CreateDocument("application/json")
    ) { uri ->
        if (uri != null) {
            try {
                context.contentResolver.openOutputStream(uri)?.use { out ->
                    out.write(jsonPreview.toByteArray(Charsets.UTF_8))
                }
                statusSuccess = true
                statusMessage = "File di backup JSON salvato sul dispositivo."
            } catch (e: Exception) {
                statusSuccess = false
                statusMessage = "Errore salvataggio file: ${e.localizedMessage ?: "sconosciuto"}"
            }
        }
    }

    Dialog(onDismissRequest = onDismiss) {
        Surface(
            shape = RoundedCornerShape(22.dp),
            color = MaterialTheme.colorScheme.surface
        ) {
            Column(
                modifier = Modifier
                    .padding(18.dp)
                    .verticalScroll(rememberScrollState()),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                // Header
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text("Archivio Locale (JSON)", fontSize = 17.sp, fontWeight = FontWeight.Bold)
                        Text(
                            "$moviesCount film e $seriesCount serie TV salvati sul dispositivo",
                            fontSize = 11.sp,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                    IconButton(onClick = onDismiss, modifier = Modifier.size(32.dp)) {
                        Icon(Icons.Default.Close, contentDescription = "Chiudi", modifier = Modifier.size(18.dp))
                    }
                }

                // Import / Export feedback banner
                if (statusMessage != null && statusSuccess != null) {
                    val isOk = statusSuccess == true
                    val bannerColor = if (isOk) Color(0xFF10B981) else Color(0xFFDC2626)
                    Surface(
                        shape = RoundedCornerShape(12.dp),
                        color = bannerColor.copy(alpha = 0.12f),
                        border = BorderStroke(1.dp, bannerColor.copy(alpha = 0.4f))
                    ) {
                        Row(
                            modifier = Modifier.padding(10.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(8.dp)
                        ) {
                            Icon(
                                imageVector = if (isOk) Icons.Default.CheckCircle else Icons.Default.Error,
                                contentDescription = null,
                                tint = bannerColor,
                                modifier = Modifier.size(18.dp)
                            )
                            Text(
                                text = statusMessage!!,
                                fontSize = 12.sp,
                                fontWeight = FontWeight.SemiBold,
                                color = bannerColor
                            )
                        }
                    }
                }

                // 1. Export / Save / Share Backup
                Surface(
                    shape = RoundedCornerShape(14.dp),
                    color = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.5f),
                    border = BorderStroke(1.dp, MaterialTheme.colorScheme.outline)
                ) {
                    Column(
                        modifier = Modifier.padding(12.dp),
                        verticalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        Text("Esporta Backup", fontSize = 13.sp, fontWeight = FontWeight.Bold)
                        Text(
                            "Salva un file JSON sul dispositivo o condividilo per mettere al sicuro film e serie TV.",
                            fontSize = 11.sp,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.spacedBy(8.dp)
                        ) {
                            Button(
                                onClick = {
                                    saveJsonLauncher.launch("CineMemoir_Backup_${LocalDate.now()}.json")
                                },
                                colors = ButtonDefaults.buttonColors(
                                    containerColor = colorTheme.primaryColor,
                                    contentColor = colorTheme.onPrimaryColor
                                ),
                                shape = RoundedCornerShape(10.dp),
                                modifier = Modifier.weight(1f)
                            ) {
                                Icon(Icons.Default.SaveAlt, null, modifier = Modifier.size(16.dp))
                                Spacer(Modifier.width(5.dp))
                                Text("Salva File", fontSize = 12.sp, fontWeight = FontWeight.Bold)
                            }
                            OutlinedButton(
                                onClick = onShareJson,
                                shape = RoundedCornerShape(10.dp),
                                modifier = Modifier.weight(1f)
                            ) {
                                Icon(Icons.Default.Share, null, modifier = Modifier.size(15.dp))
                                Spacer(Modifier.width(5.dp))
                                Text("Condividi", fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
                            }
                        }
                    }
                }

                // 2. Restore / Import Backup from File or JSON Text
                Surface(
                    shape = RoundedCornerShape(14.dp),
                    color = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.5f),
                    border = BorderStroke(1.dp, MaterialTheme.colorScheme.outline)
                ) {
                    Column(
                        modifier = Modifier.padding(12.dp),
                        verticalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        Text("Ripristina da File Backup", fontSize = 13.sp, fontWeight = FontWeight.Bold)
                        Text(
                            "Seleziona un file .json esportato da CineMemoir (Android o Web) oppure incolla il testo JSON.",
                            fontSize = 11.sp,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                        Button(
                            onClick = {
                                openJsonLauncher.launch(arrayOf("application/json", "text/plain", "*/*"))
                            },
                            colors = ButtonDefaults.buttonColors(
                                containerColor = Color(0xFF2563EB),
                                contentColor = Color.White
                            ),
                            shape = RoundedCornerShape(10.dp),
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Icon(Icons.Default.UploadFile, null, modifier = Modifier.size(16.dp))
                            Spacer(Modifier.width(6.dp))
                            Text("Seleziona File JSON da Ripristinare", fontSize = 12.sp, fontWeight = FontWeight.Bold)
                        }

                        TextButton(
                            onClick = { showManualJson = !showManualJson },
                            contentPadding = PaddingValues(horizontal = 4.dp, vertical = 0.dp)
                        ) {
                            Text(
                                text = if (showManualJson) "Nascondi editor JSON manuale" else "Incolla manualmente il testo JSON",
                                fontSize = 11.sp,
                                color = colorTheme.primaryColor
                            )
                        }

                        if (showManualJson) {
                            OutlinedTextField(
                                value = rawJsonInput,
                                onValueChange = { rawJsonInput = it },
                                placeholder = { Text("Incolla qui il JSON di backup...", fontSize = 11.sp) },
                                minLines = 3,
                                maxLines = 5,
                                modifier = Modifier.fillMaxWidth()
                            )
                            Button(
                                onClick = { applyImportedJson(rawJsonInput) },
                                enabled = rawJsonInput.isNotBlank(),
                                shape = RoundedCornerShape(10.dp),
                                modifier = Modifier.fillMaxWidth()
                            ) {
                                Text("Applica JSON", fontSize = 12.sp, fontWeight = FontWeight.Bold)
                            }
                        }
                    }
                }

                // 3. Reset & Close row
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    TextButton(
                        onClick = {
                            onDismiss()
                            onOpenResetDialog()
                        },
                        colors = ButtonDefaults.textButtonColors(contentColor = Color(0xFFDC2626))
                    ) {
                        Icon(Icons.Default.DeleteForever, null, modifier = Modifier.size(16.dp))
                        Spacer(Modifier.width(4.dp))
                        Text("Reset Dati", fontWeight = FontWeight.Bold)
                    }
                    TextButton(onClick = onDismiss) { Text("Chiudi") }
                }
            }
        }
    }
}
