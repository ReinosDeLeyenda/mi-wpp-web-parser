window.WPP_AI_GUESS.register("V5", "17658", "SMSG", "OP_2138", {
  opcode: "OP_2138",
  guessedName: "SMSG_CORPSE_RECLAIM_DELAY",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["Delay", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "SMSG_CORPSE_RECLAIM_DELAY [2138 / 0x085A] (V5 / Build 17658 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
