window.WPP_AI_GUESS.register("V4", "13329", "SMSG", "OP_22396", {
  opcode: "OP_22396",
  guessedName: "SMSG_LOOT_REMOVED",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 1 > bytes.length) return null;
    fields.push(["Slot", ${bytes[off]}]); off += 1;
    return {
      title: "SMSG_LOOT_REMOVED [22396 / 0x577C] (V4 / Build 13329 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
