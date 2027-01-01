window.WPP_AI_GUESS.register("V4", "15595", "SMSG", "OP_9252", {
  opcode: "OP_9252",
  guessedName: "SMSG_USE_EQUIPMENT_SET_RESULT",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 1 > bytes.length) return null;
    fields.push(["Result", ${bytes[off]}]); off += 1;
    return {
      title: "SMSG_USE_EQUIPMENT_SET_RESULT [9252 / 0x2424] (V4 / Build 15595 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
