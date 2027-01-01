window.WPP_AI_GUESS.register("V5", "16981", "SMSG", "OP_3724", {
  opcode: "OP_3724",
  guessedName: "SMSG_LOOT_REMOVED",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 1 > bytes.length) return null;
    fields.push(["Slot", ${bytes[off]}]); off += 1;
    return {
      title: "SMSG_LOOT_REMOVED [3724 / 0x0E8C] (V5 / Build 16981 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
