window.WPP_AI_GUESS.register("V4", "15595", "SMSG", "OP_26647", {
  opcode: "OP_26647",
  guessedName: "SMSG_LOOT_REMOVED",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 1 > bytes.length) return null;
    fields.push(["Slot", ${bytes[off]}]); off += 1;
    return {
      title: "SMSG_LOOT_REMOVED [26647 / 0x6817] (V4 / Build 15595 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
