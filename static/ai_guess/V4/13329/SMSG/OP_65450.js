window.WPP_AI_GUESS.register("V4", "13329", "SMSG", "OP_65450", {
  opcode: "OP_65450",
  guessedName: "SMSG_COMPLAINT_RESULT",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 1 > bytes.length) return null;
    fields.push(["Result", ${bytes[off]}]); off += 1;
    if (off + 1 > bytes.length) return null;
    fields.push(["ComplaintType", ${bytes[off]}]); off += 1;
    return {
      title: "SMSG_COMPLAINT_RESULT [65450 / 0xFFAA] (V4 / Build 13329 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
