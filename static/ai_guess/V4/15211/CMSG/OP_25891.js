window.WPP_AI_GUESS.register("V4", "15211", "CMSG", "OP_25891", {
  opcode: "OP_25891",
  guessedName: "CMSG_SET_ACTION_BAR_TOGGLES",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 1 > bytes.length) return null;
    fields.push(["Action Bar", ${bytes[off]}]); off += 1;
    return {
      title: "CMSG_SET_ACTION_BAR_TOGGLES [25891 / 0x6523] (V4 / Build 15211 - WPP Verified)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
