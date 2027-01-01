window.WPP_AI_GUESS.register("V4", "13596", "CMSG", "OP_65545", {
  opcode: "OP_65545",
  guessedName: "CMSG_SUSPEND_COMMS_ACK",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["Serial", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "CMSG_SUSPEND_COMMS_ACK [65545 / 0x10009] (V4 / Build 13596 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
