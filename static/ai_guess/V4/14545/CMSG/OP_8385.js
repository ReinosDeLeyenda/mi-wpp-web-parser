window.WPP_AI_GUESS.register("V4", "14545", "CMSG", "OP_8385", {
  opcode: "OP_8385",
  guessedName: "CMSG_CHAT_ADDON_MESSAGE_WHISPER",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    let sEnd_8 = off; while (sEnd_8 < bytes.length && bytes[sEnd_8] !== 0) sEnd_8++;
    if (sEnd_9 >= bytes.length) return null;
    fields.push(["Prefix", new TextDecoder('utf-8').decode(bytes.slice(off, sEnd_10))]); off = sEnd_10 + 1;
    let sEnd_11 = off; while (sEnd_11 < bytes.length && bytes[sEnd_11] !== 0) sEnd_11++;
    if (sEnd_12 >= bytes.length) return null;
    fields.push(["Target Name", new TextDecoder('utf-8').decode(bytes.slice(off, sEnd_13))]); off = sEnd_13 + 1;
    let sEnd_14 = off; while (sEnd_14 < bytes.length && bytes[sEnd_14] !== 0) sEnd_14++;
    if (sEnd_15 >= bytes.length) return null;
    fields.push(["Message", new TextDecoder('utf-8').decode(bytes.slice(off, sEnd_16))]); off = sEnd_16 + 1;
    return {
      title: "CMSG_CHAT_ADDON_MESSAGE_WHISPER [8385 / 0x20C1] (V4 / Build 14545 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
