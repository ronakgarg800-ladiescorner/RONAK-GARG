import fs from 'fs';
import path from 'path';

const configPath = path.join(process.cwd(), 'firebase-applet-config.json');

if (!fs.existsSync(configPath)) {
  fs.writeFileSync(configPath, JSON.stringify({
    projectId: "ladies-corner-placeholder",
    firestoreDatabaseId: "(default)"
  }, null, 2));
  console.log('[System] Auto-generated placeholder firebase-applet-config.json');
} else {
  // If exists but empty json, ensure properties are available
  try {
    const raw = fs.readFileSync(configPath, 'utf8');
    const parsed = JSON.parse(raw);
    if (!parsed.projectId) {
      parsed.projectId = "ladies-corner-placeholder";
    }
    if (!parsed.firestoreDatabaseId) {
      parsed.firestoreDatabaseId = "(default)";
    }
    fs.writeFileSync(configPath, JSON.stringify(parsed, null, 2));
  } catch (e) {
    fs.writeFileSync(configPath, JSON.stringify({
      projectId: "ladies-corner-placeholder",
      firestoreDatabaseId: "(default)"
    }, null, 2));
  }
}
