window.WPP_AI_GUESS.register("V4", "13596", "SMSG", "OP_43232", {
  opcode: "OP_43232",
  guessedName: "SMSG_CALENDAR_SEND_NUM_PENDING",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["Pending Invites", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "SMSG_CALENDAR_SEND_NUM_PENDING [43232 / 0xA8E0] (V4 / Build 13596 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
