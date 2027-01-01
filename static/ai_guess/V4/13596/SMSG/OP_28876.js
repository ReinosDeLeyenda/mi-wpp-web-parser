window.WPP_AI_GUESS.register("V4", "13596", "SMSG", "OP_28876", {
  opcode: "OP_28876",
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
      title: "SMSG_COMPLAINT_RESULT [28876 / 0x70CC] (V4 / Build 13596 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
