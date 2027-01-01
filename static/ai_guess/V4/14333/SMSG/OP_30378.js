window.WPP_AI_GUESS.register("V4", "14333", "SMSG", "OP_30378", {
  opcode: "OP_30378",
  guessedName: "SMSG_REPORT_PVP_AFK_RESULT",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 1 > bytes.length) return null;
    fields.push(["Unk byte", ${bytes[off]}]); off += 1;
    if (off + 1 > bytes.length) return null;
    fields.push(["Unk byte", ${bytes[off]}]); off += 1;
    if (off + 1 > bytes.length) return null;
    fields.push(["Unk byte", ${bytes[off]}]); off += 1;
    const fg_14 = readFullGuid(bytes, off); if (!fg_14) return null;
    fields.push(["Unk guid", fg_15.formatted]); off = fg_15.offset;
    return {
      title: "SMSG_REPORT_PVP_AFK_RESULT [30378 / 0x76AA] (V4 / Build 14333 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
