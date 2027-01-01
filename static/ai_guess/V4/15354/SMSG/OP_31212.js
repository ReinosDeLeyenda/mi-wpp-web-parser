window.WPP_AI_GUESS.register("V4", "15354", "SMSG", "OP_31212", {
  opcode: "OP_31212",
  guessedName: "SMSG_CORPSE_RECLAIM_DELAY",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["Delay", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "SMSG_CORPSE_RECLAIM_DELAY [31212 / 0x79EC] (V4 / Build 15354 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
