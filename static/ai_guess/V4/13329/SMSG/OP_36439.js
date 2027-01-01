window.WPP_AI_GUESS.register("V4", "13329", "SMSG", "OP_36439", {
  opcode: "OP_36439",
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
      title: "SMSG_PVP_CREDIT [36439 / 0x8E57] (V4 / Build 13329 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
