window.WPP_AI_GUESS.register("V4", "15595", "SMSG", "OP_15524", {
  opcode: "OP_15524",
  guessedName: "SMSG_TIME_SYNC_REQUEST",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["Count", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "SMSG_TIME_SYNC_REQUEST [15524 / 0x3CA4] (V4 / Build 15595 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
