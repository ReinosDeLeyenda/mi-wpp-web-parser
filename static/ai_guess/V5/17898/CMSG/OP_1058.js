window.WPP_AI_GUESS.register("V5", "17898", "CMSG", "OP_1058", {
  opcode: "OP_1058",
  guessedName: "CMSG_CHAT_MESSAGE_AFK",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    let sEnd_8 = off; while (sEnd_8 < bytes.length && bytes[sEnd_8] !== 0) sEnd_8++;
    if (sEnd_9 >= bytes.length) return null;
    fields.push(["Away Message", new TextDecoder('utf-8').decode(bytes.slice(off, sEnd_10))]); off = sEnd_10 + 1;
    return {
      title: "CMSG_CHAT_MESSAGE_AFK [1058 / 0x0422] (V5 / Build 17898 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
