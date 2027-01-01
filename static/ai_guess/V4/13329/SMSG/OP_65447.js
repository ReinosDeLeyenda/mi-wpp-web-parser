window.WPP_AI_GUESS.register("V4", "13329", "SMSG", "OP_65447", {
  opcode: "OP_65447",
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
      title: "SMSG_REPORT_PVP_AFK_RESULT [65447 / 0xFFA7] (V4 / Build 13329 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
