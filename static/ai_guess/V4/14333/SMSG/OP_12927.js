window.WPP_AI_GUESS.register("V4", "14333", "SMSG", "OP_12927", {
  opcode: "OP_12927",
  guessedName: "SMSG_LOOT_REMOVED",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 1 > bytes.length) return null;
    fields.push(["Slot", ${bytes[off]}]); off += 1;
    return {
      title: "SMSG_LOOT_REMOVED [12927 / 0x327F] (V4 / Build 14333 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
