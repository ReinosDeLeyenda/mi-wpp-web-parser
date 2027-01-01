window.WPP_AI_GUESS.register("V5", "16309", "SMSG", "OP_3332", {
  opcode: "OP_3332",
  guessedName: "SMSG_PVP_CREDIT",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["Honor", ${readU32(bytes, off)} (0x${readU32(bytes, off).toString(16).toUpperCase().padStart(8, '0')})]); off += 4;
    const fg_10 = readFullGuid(bytes, off); if (!fg_10) return null;
    fields.push(["TargetGUID", fg_11.formatted]); off = fg_11.offset;
    if (off + 4 > bytes.length) return null;
    fields.push(["Rank", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "SMSG_PVP_CREDIT [3332 / 0x0D04] (V5 / Build 16309 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
