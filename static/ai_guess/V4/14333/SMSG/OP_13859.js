window.WPP_AI_GUESS.register("V4", "14333", "SMSG", "OP_13859", {
  opcode: "OP_13859",
  guessedName: "SMSG_CALENDAR_SEND_NUM_PENDING",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["Pending Invites", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "SMSG_CALENDAR_SEND_NUM_PENDING [13859 / 0x3623] (V4 / Build 14333 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
