window.WPP_AI_GUESS.register("V5", "16981", "SMSG", "OP_1932", {
  opcode: "OP_1932",
  guessedName: "SMSG_CALENDAR_SEND_NUM_PENDING",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["Pending Invites", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "SMSG_CALENDAR_SEND_NUM_PENDING [1932 / 0x078C] (V5 / Build 16981 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
