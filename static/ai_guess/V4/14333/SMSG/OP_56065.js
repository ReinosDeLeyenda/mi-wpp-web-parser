window.WPP_AI_GUESS.register("V4", "14333", "SMSG", "OP_56065", {
  opcode: "OP_56065",
  guessedName: "SMSG_JOINED_BATTLEGROUND_QUEUE",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 1 > bytes.length) return null;
    fields.push(["Flags", ${bytes[off]}]); off += 1;
    if (off + 1 > bytes.length) return null;
    fields.push(["Max Level", ${bytes[off]}]); off += 1;
    if (off + 4 > bytes.length) return null;
    fields.push(["Avg Wait Time", ${readI32(bytes, off)}]); off += 4;
    if (off + 4 > bytes.length) return null;
    fields.push(["Queue Slot", ${readI32(bytes, off)}]); off += 4;
    if (off + 4 > bytes.length) return null;
    fields.push(["Instance ID", ${readI32(bytes, off)}]); off += 4;
    if (off + 1 > bytes.length) return null;
    fields.push(["Min Level", ${bytes[off]}]); off += 1;
    const fg_20 = readFullGuid(bytes, off); if (!fg_20) return null;
    fields.push(["BG Guid", fg_21.formatted]); off = fg_21.offset;
    if (off + 1 > bytes.length) return null;
    fields.push(["Team Size", ${bytes[off]}]); off += 1;
    if (off + 4 > bytes.length) return null;
    fields.push(["Time in queue", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "SMSG_JOINED_BATTLEGROUND_QUEUE [56065 / 0xDB01] (V4 / Build 14333 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
