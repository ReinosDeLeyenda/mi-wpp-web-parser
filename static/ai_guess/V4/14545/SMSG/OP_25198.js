window.WPP_AI_GUESS.register("V4", "14545", "SMSG", "OP_25198", {
  opcode: "OP_25198",
  guessedName: "SMSG_BATTLEGROUND_WAIT_LEAVE",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 1 > bytes.length) return null;
    fields.push(["Unk", ${bytes[off]}]); off += 1;
    if (off + 4 > bytes.length) return null;
    fields.push(["Time left", ${readU32(bytes, off)} (0x${readU32(bytes, off).toString(16).toUpperCase().padStart(8, '0')})]); off += 4;
    if (off + 1 > bytes.length) return null;
    fields.push(["Min Level", ${bytes[off]}]); off += 1;
    if (off + 1 > bytes.length) return null;
    fields.push(["Unk2", ${bytes[off]}]); off += 1;
    if (off + 1 > bytes.length) return null;
    fields.push(["Unk3", ${bytes[off]}]); off += 1;
    if (off + 4 > bytes.length) return null;
    fields.push(["Queue slot", ${readI32(bytes, off)}]); off += 4;
    if (off + 1 > bytes.length) return null;
    fields.push(["Max Level", ${bytes[off]}]); off += 1;
    if (off + 4 > bytes.length) return null;
    fields.push(["Time2", ${readU32(bytes, off)} (0x${readU32(bytes, off).toString(16).toUpperCase().padStart(8, '0')})]); off += 4;
    if (off + 1 > bytes.length) return null;
    fields.push(["Teamsize", ${bytes[off]}]); off += 1;
    if (off + 4 > bytes.length) return null;
    fields.push(["Client Instance ID", ${readU32(bytes, off)} (0x${readU32(bytes, off).toString(16).toUpperCase().padStart(8, '0')})]); off += 4;
    if (off + 1 > bytes.length) return null;
    fields.push(["Unk4", ${bytes[off]}]); off += 1;
    const fg_30 = readFullGuid(bytes, off); if (!fg_30) return null;
    fields.push(["BG Guid", fg_31.formatted]); off = fg_31.offset;
    if (off + 1 > bytes.length) return null;
    fields.push(["Unk5", ${bytes[off]}]); off += 1;
    return {
      title: "SMSG_BATTLEGROUND_WAIT_LEAVE [25198 / 0x626E] (V4 / Build 14545 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
