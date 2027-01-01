window.WPP_AI_GUESS.register("V5", "16309", "SMSG", "OP_2828", {
  opcode: "OP_2828",
  guessedName: "SMSG_CALENDAR_SEND_NUM_PENDING",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["Pending Invites", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "SMSG_CALENDAR_SEND_NUM_PENDING [2828 / 0x0B0C] (V5 / Build 16309 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
