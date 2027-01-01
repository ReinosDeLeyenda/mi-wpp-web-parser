window.WPP_AI_GUESS.register("V5", "17898", "SMSG", "OP_1611", {
  opcode: "OP_1611",
  guessedName: "SMSG_BLACK_MARKET_BID_ON_ITEM_RESULT",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["MarketID", ${readI32(bytes, off)}]); off += 4;
    if (off + 4 > bytes.length) return null;
    fields.push(["Result", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "SMSG_BLACK_MARKET_BID_ON_ITEM_RESULT [1611 / 0x064B] (V5 / Build 17898 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
