window.WPP_AI_GUESS.register("V5", "17898", "SMSG", "OP_4771", {
  opcode: "OP_4771",
  guessedName: "SMSG_BLACK_MARKET_OUTBID",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["Int10", ${readI32(bytes, off)}]); off += 4;
    if (off + 4 > bytes.length) return null;
    fields.push(["Item Id", ${readI32(bytes, off)}]); off += 4;
    if (off + 4 > bytes.length) return null;
    fields.push(["Int14", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "SMSG_BLACK_MARKET_OUTBID [4771 / 0x12A3] (V5 / Build 17898 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
