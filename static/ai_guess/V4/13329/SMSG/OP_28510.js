window.WPP_AI_GUESS.register("V4", "13329", "SMSG", "OP_28510", {
  opcode: "OP_28510",
  guessedName: "SMSG_TIME_SYNC_REQUEST",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["Count", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "SMSG_TIME_SYNC_REQUEST [28510 / 0x6F5E] (V4 / Build 13329 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
