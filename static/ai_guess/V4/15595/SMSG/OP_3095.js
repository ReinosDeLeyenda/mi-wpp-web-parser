window.WPP_AI_GUESS.register("V4", "15595", "SMSG", "OP_3095", {
  opcode: "OP_3095",
  guessedName: "SMSG_CALENDAR_SEND_NUM_PENDING",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["Pending Invites", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "SMSG_CALENDAR_SEND_NUM_PENDING [3095 / 0x0C17] (V4 / Build 15595 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
