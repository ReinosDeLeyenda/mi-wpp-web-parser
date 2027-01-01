window.WPP_AI_GUESS.register("V5", "17658", "SMSG", "OP_3845", {
  opcode: "OP_3845",
  guessedName: "SMSG_TIME_SYNC_REQUEST",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["Count", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "SMSG_TIME_SYNC_REQUEST [3845 / 0x0F05] (V5 / Build 17658 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
